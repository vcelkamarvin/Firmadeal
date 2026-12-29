export function poolRoute(
  accounts: number,
  fee: number,
  directCosts: number,
  minutes: number,
) {
  if (
    [accounts, fee, directCosts, minutes].some(
      (v) => !Number.isSafeInteger(v) || v < 0,
    ) ||
    !accounts ||
    !fee ||
    accounts > 100000 ||
    fee > 100000 ||
    directCosts > 100000 ||
    minutes > 1440
  )
    return null;
  const monthly = accounts * fee;
  return {
    monthly,
    annual: monthly * 12,
    contribution: monthly - accounts * directCosts,
    weeklyDriveHours: (accounts * minutes) / 60,
  };
}
