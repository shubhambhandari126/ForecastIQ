import { prisma } from "./db";

/**
 * Brier Score: BS = (forecast - outcome)^2
 * Lower is better. 0 = perfect, 1 = worst.
 *
 * Oracle Score = (1 - avgBrierScore) * 100
 * Higher is better. 100 = perfect, 0 = worst.
 */

export function calculateBrierScore(
  forecastedProbability: number,
  actualOutcome: boolean
): number {
  const outcome = actualOutcome ? 1 : 0;
  return Math.pow(forecastedProbability - outcome, 2);
}

export async function settlePredictionScores(
  predictionId: string,
  outcome: boolean
) {
  const forecasts = await prisma.forecast.findMany({
    where: { predictionId },
  });

  // Calculate and store Brier score for each forecast
  const updates = forecasts.map((forecast) => {
    const brierScore = calculateBrierScore(forecast.confidence, outcome);
    return prisma.forecast.update({
      where: { id: forecast.id },
      data: { brierScore },
    });
  });

  await prisma.$transaction(updates);

  // Recalculate Oracle Score for each affected user
  const userIds = [...new Set(forecasts.map((f) => f.userId))];

  for (const userId of userIds) {
    await recalculateOracleScore(userId);
  }
}

export async function recalculateOracleScore(userId: string) {
  const settledForecasts = await prisma.forecast.findMany({
    where: {
      userId,
      brierScore: { not: null },
    },
  });

  if (settledForecasts.length === 0) {
    await prisma.user.update({
      where: { id: userId },
      data: { oracleScore: 0, settledCount: 0 },
    });
    return;
  }

  const avgBrier =
    settledForecasts.reduce((sum, f) => sum + (f.brierScore ?? 0), 0) /
    settledForecasts.length;

  const oracleScore = (1 - avgBrier) * 100;

  await prisma.user.update({
    where: { id: userId },
    data: {
      oracleScore: Math.round(oracleScore * 100) / 100,
      settledCount: settledForecasts.length,
    },
  });
}
