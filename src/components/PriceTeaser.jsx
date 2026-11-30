import { TrendingUp, ArrowRight } from "lucide-react";
import { usePoolPrice } from "../hooks/usePoolPrice";
import { routeHref } from "../hooks/useRoute";
import { Card, Skeleton } from "./ui";
import { formatAmount } from "../utils/format";

// A compact live price, shown on the home page
export default function PriceTeaser() {
  const { price, error } = usePoolPrice();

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
          <div className="price-now">
            {formatAmount(price.ethPerPrm, 5)} <small>ETH per PRM</small>
          </div>
          <p className="label" style={{ marginTop: 6 }}>
            1 ETH = {formatAmount(price.prmPerEth, 5)} PRM · Uniswap v4, Sepolia
          </p>
        </>
      ) : error ? (
        <p className="nft-note">The price is unavailable right now.</p>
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
