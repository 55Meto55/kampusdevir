import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import jpeg from 'npm:jpeg-js@0.4.4';
import UPNG from 'npm:upng-js@2.1.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface ImageSignature {
  v: number;
  rgbHist: number[]; // 24 floats (8 R, 8 G, 8 B)
  grid: number[];    // 16 floats (4x4 normalized luminance)
  ahash: string;     // 64-char '0'/'1' perceptual hash
}

function decodeImageBytes(bytes: Uint8Array): { width: number; height: number; rgba: Uint8Array } | null {
  try {
    // PNG magic bytes: 89 50 4E 47
    if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      const img = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
      const rgbaBuf = UPNG.toRGBA8(img)[0];
      return { width: img.width, height: img.height, rgba: new Uint8Array(rgbaBuf) };
    }
    // JPEG magic bytes: FF D8
    if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
      const decoded = jpeg.decode(bytes, { useTArray: true, maxMemoryUsageInMB: 64 });
      return { width: decoded.width, height: decoded.height, rgba: decoded.data };
    }
    return null;
  } catch {
    return null;
  }
}

function computeSignature(width: number, height: number, rgba: Uint8Array): ImageSignature {
  const rgbHist = new Array<number>(24).fill(0);
  const gridSum = new Array<number>(16).fill(0);
  const gridCnt = new Array<number>(16).fill(0);
  const hashSum = new Array<number>(64).fill(0);
  const hashCnt = new Array<number>(64).fill(0);

  // Sample up to ~64x64 pixels for speed and scale invariance
  const stepX = Math.max(1, Math.floor(width / 64));
  const stepY = Math.max(1, Math.floor(height / 64));

  for (let y = 0; y < height; y += stepY) {
    const gy = Math.min(3, Math.floor((y * 4) / height));
    const hy = Math.min(7, Math.floor((y * 8) / height));
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx] ?? 0;
      const g = rgba[idx + 1] ?? 0;
      const b = rgba[idx + 2] ?? 0;

      rgbHist[Math.min(7, r >> 5)] += 1;
      rgbHist[8 + Math.min(7, g >> 5)] += 1;
      rgbHist[16 + Math.min(7, b >> 5)] += 1;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const gx = Math.min(3, Math.floor((x * 4) / width));
      const gIdx = gy * 4 + gx;
      gridSum[gIdx] += lum;
      gridCnt[gIdx] += 1;

      const hx = Math.min(7, Math.floor((x * 8) / width));
      const hIdx = hy * 8 + hx;
      hashSum[hIdx] += lum;
      hashCnt[hIdx] += 1;
    }
  }

  // L2 normalize rgbHist
  const norm = Math.sqrt(rgbHist.reduce((s, v) => s + v * v, 0)) || 1;
  const normHist = rgbHist.map(v => Number((v / norm).toFixed(4)));

  // Normalize 4x4 grid luminance (0..1)
  const grid = gridSum.map((s, i) => Number(((gridCnt[i] ? s / gridCnt[i] : 0) / 255).toFixed(4)));

  // 8x8 average perceptual hash
  const cells = hashSum.map((s, i) => (hashCnt[i] ? s / hashCnt[i] : 0));
  const mean = cells.reduce((a, b) => a + b, 0) / 64;
  const ahash = cells.map(v => (v >= mean ? '1' : '0')).join('');

  return { v: 1, rgbHist: normHist, grid, ahash };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 0 ? dot / denom : 0;
}

function computeSimilarityScore(sigA: ImageSignature, sigB: ImageSignature): {
  score: number;
  reason: string;
} {
  const colorSim = cosineSimilarity(sigA.rgbHist, sigB.rgbHist);
  const spatialSim = cosineSimilarity(sigA.grid, sigB.grid);

  let matchingBits = 0;
  const len = Math.min(sigA.ahash.length, sigB.ahash.length, 64);
  for (let i = 0; i < len; i++) {
    if (sigA.ahash[i] === sigB.ahash[i]) matchingBits += 1;
  }
  const hashSim = len > 0 ? matchingBits / len : 0;

  const combined = 0.45 * colorSim + 0.30 * spatialSim + 0.25 * hashSim;
  const score = Math.max(0, Math.min(100, Math.round(combined * 100)));

  let reason = 'Genel görsel benzerlik';
  if (score >= 88) reason = 'Çok yüksek renk ve kompozisyon eşleşmesi';
  else if (colorSim >= 0.85) reason = 'Renk tonu ve doku benzerliği';
  else if (hashSim >= 0.72) reason = 'Şekil ve yapısal düzen benzerliği';

  return { score, reason };
}

async function fetchImageSignature(url: string): Promise<ImageSignature | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    const decoded = decodeImageBytes(buf);
    if (!decoded) return null;
    return computeSignature(decoded.width, decoded.height, decoded.rgba);
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { imageUrl, excludeOwnerId, limit = 8 } = await req.json();
    if (!imageUrl || typeof imageUrl !== 'string') {
      return new Response(JSON.stringify({ error: 'imageUrl gerekli.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const querySig = await fetchImageSignature(imageUrl);
    if (!querySig) {
      return new Response(
        JSON.stringify({ error: 'Görsel analiz edilemedi. Lütfen JPEG veya PNG fotoğraf seçin.' }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: items, error } = await supabase
      .from('kd_items')
      .select('*, owner:kd_users!owner_id(*)')
      .eq('status', 'available')
      .not('image_uri', 'is', null)
      .order('created_at', { ascending: false })
      .limit(40);

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const matches: Array<{ item: unknown; similarity: number; reason: string }> = [];

    for (const item of items || []) {
      if (excludeOwnerId && item.owner_id === excludeOwnerId) continue;
      if (!item.image_uri) continue;

      let itemSig = item.image_signature as ImageSignature | null;
      if (!itemSig || itemSig.v !== 1) {
        itemSig = await fetchImageSignature(item.image_uri);
        if (itemSig) {
          await supabase
            .from('kd_items')
            .update({ image_signature: itemSig })
            .eq('id', item.id);
        }
      }

      if (!itemSig) continue;
      const { score, reason } = computeSimilarityScore(querySig, itemSig);
      matches.push({ item, similarity: score, reason });
    }

    matches.sort((a, b) => b.similarity - a.similarity);

    return new Response(
      JSON.stringify({
        ok: true,
        totalScanned: (items || []).length,
        matches: matches.slice(0, Math.min(20, Number(limit) || 8)),
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
