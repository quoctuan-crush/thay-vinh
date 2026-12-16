import { makePetalPath } from "./icons.js";

let splashActive = true;
function startSplashAnimation() {
  const maskGroup = document.getElementById("sp-mask-cutouts");
  const subLayer = document.getElementById("sp-sub-layer");
  const mainLayer = document.getElementById("sp-main-layer");
  const raysLayer = document.getElementById("sp-rays-layer");
  const statusEl = document.getElementById("splash-status");
  const t0 = performance.now();

  function mixHex(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * k);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * k);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * k);
    return `rgb(${r},${g},${b})`;
  }

  const mutedMain = [196, 214, 205];
  const mutedSub = [212, 224, 217];
  const brightSage = [116, 176, 149];
  const deepForest = [20, 56, 43];
  const emerald = [58, 122, 95];
  const mist = [236, 235, 231];

  function frame(now) {
    if (!splashActive) return;
    const sec = (now - t0) / 1000;
    const cyclePos = (sec * 10.2) % 12;

    let maskHtml = "";
    let subHtml = "";
    let mainHtml = "";
    let raysHtml = "";

    for (let k = 0; k < 6; k++) {
      // Secondary petal (slot = 2k + 1)
      const sSlot = k * 2 + 1;
      const sT = Math.max(0, Math.min(1, (sec - sSlot * 0.018) / 0.36));
      const sBloom = sT <= 0 ? 0.16 : 1 - Math.pow(1 - sT, 3);
      const sBehind = (cyclePos - sSlot + 12) % 12;
      const sPulse = sBehind < 4.5 ? Math.pow(1 - sBehind / 4.5, 1.45) : 0;

      const subIn = 6.46 * sBloom;
      const subOut = (6.46 + (23.54 - 6.46) * sBloom) * (1 + 0.065 * sPulse);
      const subHalf = 4.62 * (0.35 + 0.65 * sBloom);
      const subCol = mixHex(mutedSub, brightSage, Math.min(1, sPulse * 1.25));
      subHtml += `<path transform="rotate(${30 + k * 60})" d="${makePetalPath(subIn, subOut, subHalf)}" fill="${subCol}" />`;

      // Primary petal (slot = 2k)
      const mSlot = k * 2;
      const mT = Math.max(0, Math.min(1, (sec - mSlot * 0.018) / 0.36));
      const mBloom = mT <= 0 ? 0.16 : 1 - Math.pow(1 - mT, 3);
      const mBehind = (cyclePos - mSlot + 12) % 12;
      const mPulse = mBehind < 4.5 ? Math.pow(1 - mBehind / 4.5, 1.45) : 0;

      const mainIn = 6.0 * mBloom;
      const mainOut = (6.0 + (26.0 - 6.0) * mBloom) * (1 + 0.065 * mPulse);
      const mainHalf = 5.6 * (0.35 + 0.65 * mBloom);
      const mPath = makePetalPath(mainIn, mainOut, mainHalf);
      maskHtml += `<path transform="rotate(${k * 60})" d="${mPath}" />`;

      const mCol = mixHex(mutedMain, mPulse > 0.55 ? deepForest : emerald, Math.min(1, mPulse * 1.28));
      mainHtml += `<path transform="rotate(${k * 60})" d="${mPath}" fill="${mCol}" />`;
    }

    // Radial rays pointing outward from the center core to each active petal ("chĩa từ tâm đến các cánh")
    for (let slot = 0; slot < 12; slot++) {
      const behind = (cyclePos - slot + 12) % 12;
      const pulse = behind < 4.5 ? Math.pow(1 - behind / 4.5, 1.45) : 0;
      if (pulse <= 0.08) continue;
      const rayEnd = (4.06 + (7.25 - 4.06 + 1.45) * Math.min(1, pulse * 1.18)).toFixed(2);
      const halfW = (0.55 + 0.88 * pulse).toFixed(2);
      const target = slot % 2 === 0 ? deepForest : brightSage;
      const col = mixHex(mist, target, Math.min(1, pulse * 1.15));
      raysHtml += `<polygon transform="rotate(${slot * 30})" points="-${halfW},-2.2 0,-${rayEnd} ${halfW},-2.2" fill="${col}" />`;
    }

    maskGroup.innerHTML = maskHtml;
    subLayer.innerHTML = subHtml;
    mainLayer.innerHTML = mainHtml;
    raysLayer.innerHTML = raysHtml;
    statusEl.textContent = "Đang tải" + ".".repeat(1 + (Math.floor(sec * 3.5) % 3));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function finishSplash() {
  splashActive = false;
  document.getElementById("splash").classList.add("done");
}

export { finishSplash, startSplashAnimation };
