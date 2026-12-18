import { useState } from "react";
import { getSafeExternalUrl } from "../utils/safeUrl";

function ProductImage({ imageUrl, title }) {
  const isLocalAsset = typeof imageUrl === "string" && imageUrl.startsWith("/") && !imageUrl.startsWith("//");
  const safeImageUrl = isLocalAsset ? imageUrl : getSafeExternalUrl(imageUrl);
  const [failedUrl, setFailedUrl] = useState(null);
  const showImage = safeImageUrl && failedUrl !== safeImageUrl;

  return (
    <div className="product-image-area">
      {showImage ? (
        <img
          className="product-image"
          src={safeImageUrl}
          alt={title ? `${title} product image` : "Product image"}
          onError={() => setFailedUrl(safeImageUrl)}
        />
      ) : (
        <div className="product-image-placeholder" role="img" aria-label="Product image unavailable">
          <span aria-hidden="true">A</span>
          <small>Product image unavailable</small>
        </div>
      )}
    </div>
  );
}

export default ProductImage;
