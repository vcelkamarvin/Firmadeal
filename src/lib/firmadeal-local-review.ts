export function localSellerReview() {
  return process.env.NODE_ENV === "development" && !process.env.VERCEL &&
    process.env.FIRMADEAL_LOCAL_REVIEW === "1";
}
