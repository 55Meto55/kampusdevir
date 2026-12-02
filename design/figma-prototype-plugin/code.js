// KampüsDevir — Prototype Play bağlantılarını otomatik kurar.
// Figma → Plugins → Development → Import plugin from manifest…
// Bu klasördeki manifest.json'ı seç → Run.

function dissolve(destinationId) {
  return {
    action: {
      type: 'NODE',
      destinationId,
      navigation: 'NAVIGATE',
      transition: { type: 'DISSOLVE', duration: 0.25, easing: { type: 'EASE_OUT' } },
      preserveScrollPosition: false,
    },
    trigger: { type: 'ON_CLICK' },
  };
}

function slide(destinationId) {
  return {
    action: {
      type: 'NODE',
      destinationId,
      navigation: 'NAVIGATE',
      transition: {
        type: 'SLIDE_IN',
        direction: 'LEFT',
        duration: 0.3,
        easing: { type: 'EASE_OUT' },
        matchLayers: false,
      },
      preserveScrollPosition: false,
    },
    trigger: { type: 'ON_CLICK' },
  };
}

function byName(name) {
  return figma.currentPage.findOne((n) => n.name === name);
}

function setClick(fromName, toName, mode) {
  const from = byName(fromName);
  const to = byName(toName);
  if (!from || !to) {
    return { ok: false, fromName, toName, missing: !from ? fromName : toName };
  }
  from.reactions = [mode === 'slide' ? slide(to.id) : dissolve(to.id)];
  return { ok: true, fromName, toName };
}

const screens = {
  giris: '01 · Giriş',
  kesfet: '02 · Keşfet',
  detay: '03 · Detay',
  paylas: '04 · Paylaş',
  hareket: '05 · Hareketler',
  profil: '06 · Profil',
};

const results = [];
results.push(setClick('CTA/Doğrula', screens.kesfet, 'dissolve'));
results.push(setClick('CARD/USB-C hub', screens.detay, 'slide'));
results.push(setClick('CTA/Talep Gönder', screens.hareket, 'dissolve'));
results.push(setClick('CTA/Yayınla', screens.kesfet, 'dissolve'));
results.push(setClick('CTA/Çıkış', screens.giris, 'dissolve'));

// Her ekrandaki TAB/* aynı isimde birden fazla olabilir → hepsini bağla
const tabTargets = {
  'TAB/Keşfet': screens.kesfet,
  'TAB/Paylaş': screens.paylas,
  'TAB/Hareketler': screens.hareket,
  'TAB/Profil': screens.profil,
};

for (const [tabName, targetName] of Object.entries(tabTargets)) {
  const target = byName(targetName);
  const tabs = figma.currentPage.findAll((n) => n.name === tabName);
  if (!target) {
    results.push({ ok: false, fromName: tabName, missing: targetName });
    continue;
  }
  for (const tab of tabs) {
    tab.reactions = [dissolve(target.id)];
    results.push({ ok: true, fromName: `${tabName}@${tab.id}`, toName: targetName });
  }
}

const giris = byName(screens.giris);
if (giris) {
  try {
    figma.currentPage.flowStartingPoints = [
      { nodeId: giris.id, name: 'KampüsDevir MVP' },
    ];
    results.push({ ok: true, flow: true, nodeId: giris.id });
  } catch (e) {
    results.push({ ok: false, flow: false, error: String(e) });
  }
}

const ok = results.filter((r) => r.ok).length;
const fail = results.filter((r) => !r.ok);
figma.closePlugin(
  `KampüsDevir prototype: ${ok} bağlantı OK` +
    (fail.length ? ` · ${fail.length} hata: ${JSON.stringify(fail)}` : ''),
);
