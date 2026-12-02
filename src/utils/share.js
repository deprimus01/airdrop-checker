import { makeCardBlob, formatClaimAmount } from "./shareCard";

const FILE_NAME = "primus-claim.png";

export function shareText(amount) {
  return `I just claimed ${formatClaimAmount(amount)} PRM on Primus-dApp (Sepolia testnet). Check if you qualify: ${window.location.origin}`;
}

function download(blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = FILE_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Runs one of the four share actions. Returns a short result:
// "done", "cancelled" or "copied". Throws if something real went wrong.
export async function runShare(action, { amount, address }) {
  const text = shareText(amount);

  if (action === "copy") {
    await navigator.clipboard.writeText(text);
    return "copied";
  }

  if (action === "x") {
    // Open the post window first so the browser does not block it
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    download(await makeCardBlob({ amount, address }));
    return "done";
  }

  const blob = await makeCardBlob({ amount, address });

  if (action === "save") {
    download(blob);
    return "done";
  }

  // "native": the phone's own share menu, with the image attached when allowed
  const file = new File([blob], FILE_NAME, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text, title: "My Primus claim" });
    } else if (navigator.share) {
      await navigator.share({ text, title: "My Primus claim" });
    } else {
      await navigator.clipboard.writeText(text);
      download(blob);
      return "copied";
    }
    return "done";
  } catch (err) {
    if (err?.name === "AbortError") return "cancelled";
    throw err;
  }
}
