import { useSignIn } from "@/contexts/SignInContext";
import { isPriceOnEnquiry, productEnquiryLink } from "@/utils/priceOnEnquiry";
import { brandUrl } from "@/utils/brandUrl";
import { plainFeatures, specRows } from "@/utils/productSpecs";
import { useMutation,
  useQuery,
  useQueryClient, } from "@tanstack/react-query";

import { cartService,wishlistService } from "@/api";
import { setWishlisted, useWishlistIds } from "@/hooks/useWishlistIds";
import { useAuth } from "@/contexts/AuthContext";
import {
  ArrowLeft,
  Check,
  Minus,
  Plus,
  ShoppingCart,
  Heart,
  Share2,
  MessageCircle,
  Printer,
  Zap,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { logWhatsapp } from "@/utils/enquiryLog";


import { productService } from "@/api";
import { COLORS } from "@/config/theme";
import ProductCard from "@/components/product/ProductCard";
import ProductOptions from "@/components/product/ProductOptions";
import ProductPrintSheet from "@/components/product/ProductPrintSheet";
import { defaultSelection, findVariant, optionNames } from "@/utils/productOptions";
import { normalizeProduct } from "@/adapters/product.adapter";
import InnerPageHeader from "@/components/layout/InnerPageHeader";
import { productCategoryTrail, useCategoryTree } from "@/hooks/useCategories";

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { openSignIn } = useSignIn();
  const { isAuthenticated } = useAuth();

  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  // Weight / size chosen on this product (reset when another product opens).
  const [optionState, setOptionState] = useState({ slug: null, values: {} });
  const [optionHint, setOptionHint] = useState(false);

const [isImageZoomed, setIsImageZoomed] = useState(false);
const [zoomOrigin, setZoomOrigin] = useState("50% 50%");
const [detailsExpanded, setDetailsExpanded] = useState(false);

const touchStartRef = useRef(null);

function handleImageMouseMove(event) {
  // Hover zoom is for desktop and other pointer devices.
  if (event.pointerType === "touch") return;

  const rect = event.currentTarget.getBoundingClientRect();

  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;

  setZoomOrigin(`${x}% ${y}%`);
  setIsImageZoomed(true);
}

function handleImageMouseLeave() {
  setIsImageZoomed(false);
  setZoomOrigin("50% 50%");
}

function handleGalleryTouchStart(event) {
  const touch = event.touches[0];

  touchStartRef.current = {
    x: touch.clientX,
    y: touch.clientY,
  };
}

function handleGalleryTouchEnd(event) {
  if (!touchStartRef.current || images.length < 2) return;

  const touch = event.changedTouches[0];
  const deltaX = touch.clientX - touchStartRef.current.x;
  const deltaY = touch.clientY - touchStartRef.current.y;

  touchStartRef.current = null;

  // Only change photos for a clear horizontal swipe.
  // Normal vertical page scrolling remains unaffected.
  if (Math.abs(deltaX) < 45 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2) {
    return;
  }

  setActiveImage((current) =>
    deltaX < 0
      ? (current + 1) % images.length
      : (current - 1 + images.length) % images.length
  );
}

  const [addingToCart, setAddingToCart] = useState(false);
const [cartSuccess, setCartSuccess] = useState(false);
const [cartError, setCartError] = useState("");


async function handleAddToCart({ checkout = false } = {}) {
  setCartError("");
  setCartSuccess(false);

  // Products sold in several weights / sizes: one must be chosen first.
  if (hasOptions && !selectedVariant) {
    setOptionHint(true);
    setCartError(`Please choose ${optionNames(productOptions)} first.`);
    return;
  }

  if (!isAuthenticated) {
    openSignIn();

    return;
  }

  if (!product?._id) {
    setCartError("Unable to add this product to cart.");
    return;
  }

  try {
    setAddingToCart(true);

    await cartService.addToCart(
      product._id,
      quantity,
      selectedVariant?.variantId || ""
    );

    await queryClient.invalidateQueries({
  queryKey: ["cart"],
});

    if (checkout) {
      navigate("/checkout");
      return;
    }

    setCartSuccess(true);

    setTimeout(() => {
      setCartSuccess(false);
    }, 3000);
  } catch (error) {
    console.error("Add to cart failed:", error);

    setCartError(
      error?.response?.data?.message ||
        "Unable to add product to cart."
    );
  } finally {
    setAddingToCart(false);
  }
}


  const {
    data: response,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => productService.getProductBySlug(slug),
    enabled: Boolean(slug),
  });

  const data = response?.data;
  const product = data?.product;
  const relatedProducts = data?.relatedProducts || [];

  // ---- options (weight, size …), each with its own price
  const productOptions = product?.options || [];
  const productVariants = product?.variants || [];
  const hasOptions = productOptions.length > 0 && productVariants.length > 0;
  const selection =
    optionState.slug === slug ? optionState.values : defaultSelection(productOptions);
  const selectedVariant = hasOptions
    ? findVariant(productOptions, productVariants, selection)
    : null;


  
const queryClient = useQueryClient();
const [shareMessage, setShareMessage] = useState("");

// Shared with the product cards: one request for the whole wishlist.
const wishlistIds = useWishlistIds();
const isWishlisted = Boolean(product?._id) && wishlistIds.has(String(product._id));

const wishlistMutation = useMutation({
  mutationFn: ({ productId, remove }) =>
    remove
      ? wishlistService.removeFromWishlist(productId)
      : wishlistService.addToWishlist(productId),

  onSuccess: async (_, { productId, remove }) => {
    setWishlisted(queryClient, productId, !remove);
    await queryClient.invalidateQueries({
      queryKey: ["wishlist"],
    });
  },
});

async function handleShare() {
  const url = window.location.href;

  try {
    if (navigator.share) {
      await navigator.share({
        title: product.name,
        text: `Check out ${product.name} at Kreedum Sports.`,
        url,
      });
      return;
    }

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      setShareMessage("Product link copied!");
      return;
    }

    window.prompt("Copy this product link:", url);
  } catch (error) {
    if (error?.name === "AbortError") return;

    setShareMessage("Unable to share. Copy the product URL from your browser.");
  }
}

function handleWishlist() {
  if (!isAuthenticated) {
    openSignIn();
    return;
  }

  if (!product?._id || wishlistMutation.isPending) return;

  wishlistMutation.mutate({
    productId: product._id,
    remove: isWishlisted,
  });
}


  const productImages = useMemo(() => {
    if (!product) return [];

    const list = Array.isArray(product.images)
      ? product.images.filter(Boolean)
      : [];

    if (product.thumbnail && !list.includes(product.thumbnail)) {
      list.unshift(product.thumbnail);
    }

    return list;
  }, [product]);

  // Photos of individual options (a 10 kg plate …) go after the main ones.
  const images = [
    ...productImages,
    ...new Set(
      productVariants
        .map((variant) => variant.image)
        .filter((image) => image && !productImages.includes(image))
    ),
  ];

  // Specifications table rows (besides SKU and Brand), and the features not in it.
  const specificationRows = specRows(product);
  const featureList = plainFeatures(product, specificationRows);
  const hasSpecifications =
    product && (Boolean(product.sku || (product.brand && product.brand !== "Unknown")) || specificationRows.length > 0);

  // Home / Cardio / Treadmills / Commercial Treadmill — from the category menu.
  const { bySlug: categoriesBySlug } = useCategoryTree();
  const categoryTrail = productCategoryTrail(
    {
      department: product?.department,
      parentCategory: product?.parentCategory,
      childCategory: product?.childCategory,
    },
    categoriesBySlug
  );
  const productCategoryLink = categoryTrail.at(-1)?.to || "/categories";

  function handleOptionChange(name, value) {
    const values = { ...selection, [name]: value };
    setOptionState({ slug, values });
    setOptionHint(false);
    setCartError("");

    // Show the chosen option's photo.
    const variant = findVariant(productOptions, productVariants, values);
    const imageIndex = variant?.image ? images.indexOf(variant.image) : -1;
    if (imageIndex >= 0) {
      setActiveImage(imageIndex);
      setIsImageZoomed(false);
    }
  }

  function increaseQuantity() {
    setQuantity((current) => current + 1);
  }

  function decreaseQuantity() {
    setQuantity((current) => Math.max(1, current - 1));
  }

  function getStockLabel() {
    if (selectedVariant && selectedVariant.inStock === false) return "Out of Stock";

    switch (product?.stockStatus) {
      case "in_stock":
        return "In Stock";
      case "out_of_stock":
        return "Out of Stock";
      case "preorder":
        return "Preorder";
      case "enquiry_only":
        return "Enquiry Only";
      default:
        return "Check Availability";
    }
  }

  if (isLoading) {
    return <ProductDetailLoading />;
  }

  if (isError || !product) {
    return (
      <main className="min-h-screen bg-[#F6F8FC] pt-24">
        <div className="min-h-[60vh] flex items-center justify-center px-6">
          <div className="text-center">
            <h1
              className="text-2xl font-bold"
              style={{ color: COLORS.navy }}
            >
              Product Not Found
            </h1>

            <p className="mt-2 text-gray-500">
              We couldn't load this product.
            </p>

            <Link
              to="/categories"
              className="inline-flex items-center gap-2 mt-6 font-semibold"
              style={{ color: COLORS.blue }}
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Products
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // With options, the chosen option's own price; until one is chosen, the
  // range from the cheapest to the most expensive.
  const sellingPrice = Number(selectedVariant ? selectedVariant.sellingPrice : product.sellingPrice) || 0;
  const mrp = Number(selectedVariant ? selectedVariant.mrp : product.mrp) || 0;
  const discount = selectedVariant
    ? mrp > sellingPrice
      ? Math.round(((mrp - sellingPrice) / mrp) * 100)
      : 0
    : Number(product.discountPercent) || 0;
  const maxPrice = Number(product.maxPrice) || sellingPrice;
  const showPriceRange = hasOptions && !selectedVariant && maxPrice > sellingPrice;
  const sku = selectedVariant?.sku || product.sku;

  // No price (or marked enquiry only): show "Price on request" and Enquire, never ₹0.
  const isEnquiryOnly = isPriceOnEnquiry(product);
  const enquiryLink = productEnquiryLink(product, {
    sku: selectedVariant?.sku || product.sku,
    quantity,
    url: window.location.href,
    withPrice: isEnquiryOnly ? 0 : sellingPrice,
  });
  const logEnquiry = () =>
    logWhatsapp("product-page", { productSlug: product.slug, sku: selectedVariant?.sku || product.sku || "", quantity });
  const isInStock =
    product.stockStatus === "in_stock" &&
    (!hasOptions ||
      (selectedVariant
        ? selectedVariant.inStock !== false
        : productVariants.some((variant) => variant.inStock !== false)));

  return (
    <main className="min-h-screen bg-[#F6F8FC]">
    <ProductPrintSheet
      product={product}
      image={images[activeImage] || images[0]}
      sku={sku}
      price={{ isEnquiryOnly, sellingPrice, mrp, discount, maxPrice, showPriceRange }}
      specificationRows={specificationRows}
      featureList={featureList}
      options={productOptions}
      variants={hasOptions ? productVariants : []}
    />
    <InnerPageHeader
     eyebrow="Kreedum Sports"
    title={product.name}
    breadcrumbs={
      categoryTrail.length
        ? [{ label: "Home", to: "/" }, ...categoryTrail]
        : []
    }
  />
 
      {/* =====================================================
          PRODUCT MAIN
      ====================================================== */}

      <section className="max-w-7xl mx-auto px-6 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
          {/* IMAGE GALLERY */}
          
{/* IMAGE GALLERY */}
<div>
  <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white">
    <div
      className="group relative aspect-square overflow-hidden p-6 md:p-10"
      onMouseMove={handleImageMouseMove}
      onMouseLeave={handleImageMouseLeave}
      onTouchStart={handleGalleryTouchStart}
      onTouchEnd={handleGalleryTouchEnd}
    >
      {images.length > 0 ? (
        <img
  src={images[activeImage]}
  alt={product.name}
  draggable={false}
  onClick={() => setIsImageZoomed((prev) => !prev)}
  className={`product-image-zoom h-full w-full select-none object-contain ${
    isImageZoomed
      ? "scale-150 cursor-zoom-out"
      : "scale-100 cursor-zoom-in"
  } transition-transform duration-200 ease-out`}
/>
      ) : (
        <div
          className="flex h-full items-center justify-center text-7xl font-bold"
          style={{ color: COLORS.blue }}
        >
          K
        </div>
      )}

      {/* Mobile swipe hint */}
      {images.length > 1 && (
        <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 md:hidden">
          {images.map((image, index) => (
            <span
              key={`${image}-${index}`}
              className={`h-1.5 rounded-full transition-all ${
                activeImage === index
                  ? "w-5 bg-[#2C62E0]"
                  : "w-1.5 bg-gray-300"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  </div>

  {/* Clickable thumbnails */}
  {images.length > 1 && (
    <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
      {images.map((image, index) => (
        <button
          key={`${image}-${index}`}
          type="button"
          onClick={() => {
            setActiveImage(index);
            setIsImageZoomed(false);
          }}
          aria-label={`View product image ${index + 1}`}
          aria-pressed={activeImage === index}
          className={`h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl border bg-white transition-all ${
            activeImage === index
              ? "border-[#2C62E0] ring-2 ring-[#2C62E0]/20"
              : "border-gray-200"
          }`}
        >
          <img
            src={image}
            alt={`${product.name} image ${index + 1}`}
            loading="lazy"
            draggable={false}
            className="h-full w-full object-contain p-2"
          />
        </button>
      ))}
    </div>
  )}
</div>




          {/* PRODUCT INFO */}
          <div className="flex flex-col">
            {product.brand && product.brand !== "Unknown" && (
              <p className="text-xs font-bold tracking-[0.18em] uppercase">
                {/* The brand name opens that brand's page. */}
                <Link to={brandUrl(product)} className="hover:underline" style={{ color: COLORS.blue }}>
                  {product.brand}
                </Link>
              </p>
            )}

            <h1
              className="mt-2 text-3xl md:text-4xl font-bold leading-tight"
              style={{ color: COLORS.navy }}
            >
              {product.name}
            </h1>

            {sku && (
              <p className="mt-3 text-sm text-gray-500">
                SKU: {sku}
              </p>
            )}

            
{/* Share and Wishlist */}
<div className="mt-5 flex flex-wrap items-center gap-3">
  <button
  type="button"
  onClick={handleShare}
  aria-label="Share product"
  title="Share product"
  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white transition hover:bg-gray-50"
>
  <Share2 className="h-5 w-5" />
</button>

  {/* Prints / saves as PDF only the product (ProductPrintSheet). */}
  <button
    type="button"
    onClick={() => window.print()}
    aria-label="Print or save as PDF"
    title="Print or save as PDF"
    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white transition hover:bg-gray-50"
  >
    <Printer className="h-5 w-5" />
  </button>

  <button
    type="button"
    onClick={handleWishlist}
    disabled={
      wishlistMutation.isPending
    }
    aria-pressed={isWishlisted}
    aria-label={
      isWishlisted
        ? "Remove product from wishlist"
        : "Add product to wishlist"
    }
    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[#EAF0FF] disabled:cursor-wait disabled:opacity-60"
    // style={{
    //   color: isWishlisted ? COLORS.blue : COLORS.navy,
    //   borderColor: isWishlisted
    //     ? COLORS.blue
    //     : "rgba(14,26,61,0.15)",
    //   backgroundColor: isWishlisted
    //     ? COLORS.tint
    //     : COLORS.white,
    // }}
  >
    <Heart
      className="h-4 w-4"
      fill={isWishlisted ? "currentColor" : "none"}
      style={{ color: isWishlisted ? "#DC2626" : COLORS.navy }}

    />

    {/* {wishlistMutation.isPending
      ? "Updating..."
      : isWishlisted
      ? "Wishlisted"
      : "Add to Wishlist"} */}
  </button>

<a
  href={enquiryLink}
  onClick={logEnquiry}
  target="_blank"
  rel="noopener noreferrer"
  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-green-50"
  style={{
    color: "#128C4A",
    borderColor: "#B7E4C7",
    backgroundColor: "#F0FFF5",
  }}
>
  <MessageCircle className="h-4 w-4" />
  Enquire Now
</a>

</div>

{shareMessage && (
  <p className="mt-2 text-sm" role="status" aria-live="polite">
    {shareMessage}
  </p>
)}

{wishlistMutation.isError && (
  <p className="mt-2 text-sm text-red-600" role="alert">
    {wishlistMutation.error?.response?.data?.message ||
      "Unable to update your wishlist. Please try again."}
  </p>
)}


            {/* Price */}
            {isEnquiryOnly ? (
              <div className="mt-7">
                <span className="text-2xl md:text-3xl font-bold" style={{ color: COLORS.navy }}>
                  Price on request
                </span>
                <p className="mt-1 text-sm text-gray-500">
                  Send us an enquiry and we&apos;ll share the best price.
                </p>
              </div>
            ) : (
            <div className="mt-7 flex items-end gap-3 flex-wrap">
              <span
                className="text-3xl md:text-4xl font-bold"
                style={{ color: COLORS.navy }}
              >
                ₹{sellingPrice.toLocaleString("en-IN")}
                {showPriceRange && <> – ₹{maxPrice.toLocaleString("en-IN")}</>}
              </span>

              {!showPriceRange && mrp > sellingPrice && (
                <span className="text-lg text-gray-400 line-through">
                  ₹{mrp.toLocaleString("en-IN")}
                </span>
              )}

              {!showPriceRange && discount > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#EAF0FF] text-[#2C62E0] text-sm font-bold">
                  {discount}% OFF
                </span>
              )}
            </div>
            )}

            {/* Stock */}
            <div className="mt-6 flex items-center gap-2">
              {isInStock && (
                <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
              )}

              <span
                className={`text-sm font-semibold ${
                  isInStock
                    ? "text-green-600"
                    : isEnquiryOnly
                    ? "text-[#2C62E0]"
                    : "text-gray-500"
                }`}
              >
                {getStockLabel()}
              </span>
            </div>

            {product.readyStock && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-sm font-semibold text-emerald-700">
                <Zap className="h-4 w-4" fill="currentColor" />
                Ready stock at our store: fastest delivery or pick-up
              </p>
            )}

            {product.availabilityMessage && (
              <p className="mt-2 text-sm text-gray-500">
                {product.availabilityMessage}
              </p>
            )}

            {/* Options: weight, size … */}
            {hasOptions && !isEnquiryOnly && (
              <ProductOptions
                options={productOptions}
                variants={productVariants}
                selection={selection}
                onChange={handleOptionChange}
                highlight={optionHint}
              />
            )}

            {/* Quantity */}
            {isInStock && (
              <div className="mt-7">
                <p className="text-sm font-semibold mb-2">
                  Quantity
                </p>

                <div className="inline-flex items-center border border-gray-200 rounded-xl bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    className="w-11 h-11 flex items-center justify-center hover:bg-gray-100"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <span className="w-12 text-center font-semibold">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={increaseQuantity}
                    className="w-11 h-11 flex items-center justify-center hover:bg-gray-100"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}


            

            {/* Actions */}
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              {isEnquiryOnly ? (
                <a
                  href={enquiryLink}
                  onClick={logEnquiry}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-white transition-all hover:-translate-y-0.5"
                  style={{
                    backgroundColor: COLORS.blue,
                  }}
                >
                  <MessageCircle className="w-5 h-5" />
                  Enquire Now
                </a>
              ) : (
                <>
                <button
  type="button"
  onClick={() => handleAddToCart()}
  disabled={!isInStock || addingToCart}
  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold border transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#EAF0FF]"
  style={{
    color: COLORS.navy,
    borderColor: "rgba(14,26,61,0.15)",
  }}
>
  <ShoppingCart className="w-5 h-5" />

  {addingToCart ? "Adding..." : "Add to Cart"}
</button>

                  <button
                    type="button"
                    disabled={!isInStock || addingToCart}
                    onClick={() => handleAddToCart({ checkout: true })}
                    className="flex-1 px-6 py-3.5 rounded-xl font-semibold text-white transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: COLORS.blue,
                    }}
                  >
                    Buy Now
                  </button>
                </>
              )}
            </div>

{cartSuccess && (
  <div
    className="mt-4 rounded-xl px-4 py-3 text-sm font-medium"
    style={{
      backgroundColor: COLORS.tint,
      color: COLORS.blueDark,
    }}
  >
    Product added to your cart successfully.
  </div>
)}

{cartError && (
  <div className="mt-4 rounded-xl px-4 py-3 text-sm font-medium bg-red-50 text-red-600">
    {cartError}
  </div>
)}


            {/* Quick trust information */}
            <div className="mt-8 border-t border-gray-100 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EAF0FF] flex items-center justify-center">
                  <Check
                    className="w-4 h-4"
                    style={{ color: COLORS.blue }}
                  />
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    Genuine Products
                  </p>
                  <p className="text-xs text-gray-500">
                    Trusted Kreedum catalogue
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EAF0FF] flex items-center justify-center">
                  <Check
                    className="w-4 h-4"
                    style={{ color: COLORS.blue }}
                  />
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    Customer Support
                  </p>
                  <p className="text-xs text-gray-500">
                    Assistance when you need it
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


{/* =====================================================
    PRODUCT SPECIFICATIONS
====================================================== */}

{hasSpecifications && (
  <section className="max-w-7xl mx-auto px-6 pb-8">
    <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8">
      <h2
        className="text-2xl font-bold mb-6"
        style={{ color: COLORS.navy }}
      >
        Product Specifications
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 border border-gray-100 rounded-2xl overflow-hidden">
        <Specification label="SKU" value={product.sku} />
        <Specification
          label="Brand"
          value={
            product.brand && product.brand !== "Unknown" ? (
              <Link to={brandUrl(product)} className="text-[#2C62E0] hover:underline">
                {product.brand}
              </Link>
            ) : null
          }
        />
        {specificationRows.map((row) => (
          <Specification key={row.label} label={row.label} value={row.value} />
        ))}
      </div>
    </div>
  </section>
)}
   
{/* =====================================================
    PRODUCT DETAILS
====================================================== */}

{Boolean(product.descriptionText ||
  product.descriptionHtml ||
  featureList.length ||
  product.highlights?.length) && (
  <section className="max-w-7xl mx-auto px-6 pb-8">
    <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8">

      {/* COLLAPSIBLE CONTENT */}
      <div
        className={`overflow-hidden transition-all duration-300 ${
          detailsExpanded ? "max-h-none" : "max-h-[420px]"
        }`}
      >
        <h2
          className="text-2xl font-bold"
          style={{ color: COLORS.navy }}
        >
          Product Details
        </h2>

        {/* Description */}
        {(product.descriptionText || product.descriptionHtml) && (
          <div className="mt-6">
            <h3
              className="text-lg font-semibold"
              style={{ color: COLORS.navy }}
            >
              Description
            </h3>

            {product.descriptionText ? (
              <p className="mt-3 text-gray-600 leading-7 whitespace-pre-line">
                {product.descriptionText}
              </p>
            ) : (
              <div
                className="mt-3 text-gray-600 leading-7"
                dangerouslySetInnerHTML={{
                  __html: product.descriptionHtml,
                }}
              />
            )}
          </div>
        )}

        {/* Highlights */}
        {product.highlights?.length > 0 && (
          <div className="mt-7">
            <h3
              className="text-lg font-semibold"
              style={{ color: COLORS.navy }}
            >
              Highlights
            </h3>

            <ul className="mt-3 grid sm:grid-cols-2 gap-3">
              {product.highlights.map((item, index) => (
                <li key={index} className="flex gap-2 text-gray-600">
                  <Check
                    className="w-4 h-4 mt-1 flex-shrink-0"
                    style={{ color: COLORS.blue }}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Features */}
        {featureList.length > 0 && (
          <div className="mt-7">
            <h3
              className="text-lg font-semibold"
              style={{ color: COLORS.navy }}
            >
              Features
            </h3>

            <ul className="mt-3 grid sm:grid-cols-2 gap-3">
              {featureList.map((item, index) => (
                <li key={index} className="flex gap-2 text-gray-600">
                  <Check
                    className="w-4 h-4 mt-1 flex-shrink-0"
                    style={{ color: COLORS.blue }}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* VIEW MORE / LESS */}
      <button
        type="button"
        onClick={() => setDetailsExpanded((prev) => !prev)}
        aria-expanded={detailsExpanded}
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#2C62E0] hover:text-[#1F49B8] transition-colors"
      >
        {detailsExpanded ? "View less ↑" : "View more ↓"}
      </button>
    </div>
  </section>
)}


      {/* =====================================================
          RELATED PRODUCTS
      ====================================================== */}

      {relatedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 pb-16">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: COLORS.blue }}
              >
                Explore More
              </p>

              <h2
                className="mt-1 text-2xl md:text-3xl font-bold"
                style={{ color: COLORS.navy }}
              >
                Related Products
              </h2>
            </div>

            <Link
              to={productCategoryLink}
              className="text-sm font-semibold"
              style={{ color: COLORS.blue }}
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {relatedProducts.map((relatedProduct) => (
              <ProductCard
                key={
                  relatedProduct._id ||
                  relatedProduct.slug
                }
                product={normalizeProduct(relatedProduct)}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function Specification({ label, value }) {
  if (!value) return null;

  return (
    <div className="flex justify-between gap-4 px-4 py-3 border-b border-r border-gray-100 text-sm">
      <span className="text-gray-500">
        {label}
      </span>

      <span className="font-medium text-gray-800 text-right">
        {value}
      </span>
    </div>
  );
}

function ProductDetailLoading() {
  return (
    <main className="min-h-screen bg-[#F6F8FC] pt-24">
      <section className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-square bg-gray-200 rounded-3xl animate-pulse" />

          <div>
            <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />

            <div className="h-10 w-4/5 bg-gray-200 rounded mt-4 animate-pulse" />

            <div className="h-4 w-32 bg-gray-200 rounded mt-4 animate-pulse" />

            <div className="h-10 w-40 bg-gray-200 rounded mt-8 animate-pulse" />

            <div className="h-5 w-24 bg-gray-200 rounded mt-6 animate-pulse" />

            <div className="h-12 w-full bg-gray-200 rounded-xl mt-8 animate-pulse" />

            <div className="h-12 w-full bg-gray-200 rounded-xl mt-3 animate-pulse" />
          </div>
        </div>
      </section>
    </main>
  );
}