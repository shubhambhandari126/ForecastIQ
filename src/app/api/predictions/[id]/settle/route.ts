import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { settlePredictionScores } from "@/lib/scoring";

const QUORUM = 5;
const SUPERMAJORITY = 0.67;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  if (!user.humanityVerified) {
    return Response.json(
      { error: "Only humanity-verified users can vote on settlements" },
      { status: 403 }
    );
  }

  const { id: predictionId } = await params;

  const prediction = await prisma.prediction.findUnique({
    where: { id: predictionId },
  });

  if (!prediction) {
    return Response.json({ error: "Prediction not found" }, { status: 404 });
  }

  if (prediction.status !== "open") {
    return Response.json(
      { error: "Prediction is already settled" },
      { status: 400 }
    );
  }

  if (new Date(prediction.resolutionDate) > new Date()) {
    return Response.json(
      { error: "Resolution date has not passed yet" },
      { status: 400 }
    );
  }

  const { vote, evidence } = await request.json();

  if (typeof vote !== "boolean") {
    return Response.json(
      { error: "Vote must be true (YES) or false (NO)" },
      { status: 400 }
    );
  }

  // Upsert settlement vote
  await prisma.settlementVote.upsert({
    where: {
      predictionId_userId: { predictionId, userId: user.id },
    },
    update: { vote, evidence: evidence || null },
    create: {
      predictionId,
      userId: user.id,
      vote,
      evidence: evidence || null,
    },
  });

  // Check if quorum + supermajority reached
  const allVotes = await prisma.settlementVote.findMany({
    where: { predictionId },
  });

  if (allVotes.length >= QUORUM) {
    const yesVotes = allVotes.filter((v) => v.vote).length;
    const noVotes = allVotes.length - yesVotes;
    const yesRatio = yesVotes / allVotes.length;
    const noRatio = noVotes / allVotes.length;

    let outcome: boolean | null = null;
    if (yesRatio >= SUPERMAJORITY) outcome = true;
    else if (noRatio >= SUPERMAJORITY) outcome = false;

    if (outcome !== null) {
      await prisma.prediction.update({
        where: { id: predictionId },
        data: {
          status: outcome ? "settled_yes" : "settled_no",
          outcome,
          resolvedAt: new Date(),
        },
      });

      // Calculate Brier scores for all forecasters
      await settlePredictionScores(predictionId, outcome);

      return Response.json({
        settled: true,
        outcome,
        totalVotes: allVotes.length,
      });
    }
  }

  return Response.json({
    settled: false,
    totalVotes: allVotes.length,
    quorumNeeded: QUORUM,
    message: "Vote recorded. Waiting for quorum/supermajority.",
  });
}
