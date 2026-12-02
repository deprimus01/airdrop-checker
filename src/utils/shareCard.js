// Draws the "Coin glow" share card (1200 x 628, the size X and link previews
// use) onto a canvas, entirely in the browser. Nothing is uploaded.
const W = 1200;
const H = 628;
const PIXEL = '"Pixelify Sans Variable"';

// Confetti: x, y (in a 600 x 314 layout), kind
const CONFETTI = [
  [30, 40, ""],
  [110, 24, "w"],
  [330, 30, "d"],
  [470, 70, ""],
  [560, 150, "w"],
  [40, 250, "d"],
  [300, 280, "w"],
  [520, 260, ""],
  [200, 60, "d"],
  [580, 40, "w"],
];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const formatClaimAmount = (amount) =>
  Number(amount).toLocaleString(undefined, { maximumFractionDigits: 4 });

export const shortAddress = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// amount: number of PRM claimed. address: pass a wallet address to show it,
// or null to show "A Primus claimer".
export async function drawShareCard(canvas, { amount, address }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const body = getComputedStyle(document.body).fontFamily;

  // Make sure the fonts are ready before drawing text with them
  try {
    await Promise.all([
      document.fonts.load(`700 64px ${PIXEL}`),
      document.fonts.load(`600 24px ${PIXEL}`),
      document.fonts.load("400 24px " + body),
    ]);
  } catch {
    // Draw with whatever font is available
  }
  const logo = await loadImage("/prm-logo.png");

  ctx.clearRect(0, 0, W, H);

  // Background with a mint glow on the left and an indigo glow at the corner
  ctx.save();
  roundRect(ctx, 0, 0, W, H, 44);
  ctx.clip();
  ctx.fillStyle = "#0a101c";
  ctx.fillRect(0, 0, W, H);
  let glow = ctx.createRadialGradient(240, 314, 0, 240, 314, 660);
  glow.addColorStop(0, "rgba(25, 230, 140, 0.36)");
  glow.addColorStop(0.7, "rgba(25, 230, 140, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  glow = ctx.createRadialGradient(W, H, 0, W, H, 720);
  glow.addColorStop(0, "rgba(124, 140, 255, 0.24)");
  glow.addColorStop(0.7, "rgba(124, 140, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  for (const [x, y, kind] of CONFETTI) {
    ctx.save();
    ctx.translate(x * 2 + 10, y * 2 + 10);
    ctx.rotate((((x * 7) % 90) * Math.PI) / 180);
    ctx.fillStyle = kind === "w" ? "#ffffff" : "#19e68c";
    if (kind === "d") roundRect(ctx, -18, -4, 36, 8, 4);
    else roundRect(ctx, -10, -10, 20, 20, 4);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Border
  roundRect(ctx, 2, 2, W - 4, H - 4, 44);
  ctx.strokeStyle = "rgba(25, 230, 140, 0.45)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Coin with a glow and a dashed ring
  ctx.save();
  ctx.shadowColor = "rgba(25, 230, 140, 0.5)";
  ctx.shadowBlur = 120;
  ctx.fillStyle = "#0a101c";
  ctx.beginPath();
  ctx.arc(230, 314, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(230, 314, 150, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(logo, 80, 164, 300, 300);
  ctx.restore();
  ctx.save();
  ctx.setLineDash([16, 14]);
  ctx.strokeStyle = "#12c777";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(230, 314, 182, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Text
  const setSpacing = (px) => {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
  };
  const textX = 480;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  setSpacing(4);
  ctx.fillStyle = "#a7b2d1";
  ctx.font = `600 44px ${PIXEL}`;
  ctx.fillText("I CLAIMED", textX, 228);
  setSpacing(0);

  // Shrink the number a little if it is very long, so it always fits
  const amountText = formatClaimAmount(amount);
  let size = 152;
  const room = W - textX - 60;
  for (; size > 64; size -= 8) {
    ctx.font = `700 ${size}px ${PIXEL}`;
    const unit = size * 0.4;
    ctx.font = `700 ${size}px ${PIXEL}`;
    if (ctx.measureText(amountText).width + unit * 2.2 <= room) break;
  }
  ctx.font = `700 ${size}px ${PIXEL}`;
  const amountWidth = ctx.measureText(amountText).width;
  ctx.save();
  ctx.shadowColor = "rgba(25, 230, 140, 0.5)";
  ctx.shadowBlur = 60;
  ctx.fillStyle = "#19e68c";
  ctx.fillText(amountText, textX, 388);
  ctx.restore();
  ctx.fillStyle = "#eaf0ff";
  ctx.font = `700 ${Math.round(size * 0.4)}px ${PIXEL}`;
  ctx.fillText("PRM", textX + amountWidth + 16, 388);

  ctx.fillStyle = "#a7b2d1";
  ctx.font = `400 30px ${body}`;
  ctx.fillText(address ? shortAddress(address) : "A Primus claimer", textX, 446);

  // Footer: brand name and the testnet note, centred
  ctx.font = `600 30px ${PIXEL}`;
  const brand = "Primus-dApp";
  const brandWidth = ctx.measureText(brand).width;
  ctx.font = `400 24px ${body}`;
  const note = "Sepolia testnet · tokens have no real value";
  const noteWidth = ctx.measureText(note).width;
  const startX = (W - (brandWidth + 20 + noteWidth)) / 2;
  ctx.fillStyle = "#eaf0ff";
  ctx.font = `600 30px ${PIXEL}`;
  ctx.fillText(brand, startX, H - 34);
  ctx.fillStyle = "#a7b2d1";
  ctx.font = `400 24px ${body}`;
  ctx.fillText(note, startX + brandWidth + 20, H - 34);
}

export async function makeCardBlob(options) {
  const canvas = document.createElement("canvas");
  await drawShareCard(canvas, options);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not make the image"))), "image/png"),
  );
}
