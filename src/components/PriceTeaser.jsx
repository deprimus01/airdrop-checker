import { TrendingUp, ArrowRight } from "lucide-react";
import { usePoolPrice } from "../hooks/usePoolPrice";
import { routeHref } from "../hooks/useRoute";
import { Card, Skeleton, ErrorNote } from "./ui";
import { usePriceFlash } from "../hooks/usePriceFlash";
import { formatAmount } from "../utils/format";

// A compact live price, shown on the home page
export default function PriceTeaser() {
  const { price, error, refresh } = usePoolPrice();
  const flash = usePriceFlash(price?.ethPerPrm);

  return (
    <Card
      title="PRM price"
      icon={TrendingUp}
      action={
        <a className="btn sm secondary" href={routeHref("trade")}>
          Trade
          <ArrowRight size={14} />
        </a>
      }
    >
      {price ? (
        <>
          <div
            className={`price-now price-flash${flash ? ` ${flash.dir}` : ""}`}
            key={flash?.id ?? 0}
          >
            {formatAmount(price.ethPerPrm, 5)} <small>ETH per PRM</small>
            {flash && (
              <span className={`price-chip ${flash.dir}`}>
                {flash.dir === "up" ? "▲" : "▼"} {flash.pct.toFixed(1)}%
              </span>
            )}
          </div>
          <p className="label" style={{ marginTop: 6 }}>
            1 ETH = {formatAmount(price.prmPerEth, 5)} PRM · Uniswap v4, Sepolia
          </p>
        </>
      ) : error ? (
        <ErrorNote onRetry={refresh}>The price is unavailable right now.</ErrorNote>
      ) : (
        <>
          <Skeleton width="70%" height={34} />
          <div style={{ height: 8 }} />
          <Skeleton width="50%" height={14} />
        </>
      )}
    </Card>
  );
}
