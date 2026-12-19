import { NextResponse } from "next/server";
import { getPublicBotConfig } from "@/lib/bots";

type RouteParams = Promise<{
  botId: string;
}>;

export async function GET(
  _request: Request,
  context: { params: RouteParams },
) {
  const { botId } = await context.params;
  const config = await getPublicBotConfig(botId);

  if (!config) {
    return NextResponse.json(
      { error: "Bot not found" },
      { status: 404 },
    );
  }

  return NextResponse.json(config, {
    headers: {
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
