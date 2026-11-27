import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { backendFetch } from "@/lib/backendClient";

async function getAuthenticatedUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return null;
  }

  const userId = (session.user as any).id;

  if (!userId || typeof userId !== "string" || userId.trim() === "") {
    return null;
  }

  return userId;
}

async function callBackend(method: "GET" | "POST", body?: string): Promise<Response> {
  const userId = await getAuthenticatedUserId();

  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized - please log in" },
      { status: 401 }
    );
  }

  try {
    const response = await backendFetch("/api/tasks", {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-User-Id": userId,
      },
      body: method === "POST" ? body : undefined,
    });

    return response;
  } catch (err: any) {
    console.error(`Backend ${method} request failed:`, err?.message || err);

    return NextResponse.json(
      { error: "Unable to reach backend service" },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest) {
  const response = await callBackend("GET");

  // Only a genuine 404 means "nothing saved yet" (the backend itself answers 204).
  // Any other failure must reach the client as an error so it never treats a
  // failed load as "empty" and overwrites the user's real data.
  if (response.status === 404) {
    return new NextResponse(null, { status: 204 });
  }
  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    console.error(`Backend GET failed with ${response.status}:`, errorText.slice(0, 200));
    return NextResponse.json(
      { error: "Failed to load data" },
      { status: response.status >= 500 ? 502 : response.status }
    );
  }

  if (response.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const responseBody = await response.arrayBuffer();
  const contentType = response.headers.get("content-type") || "application/json";

  return new NextResponse(responseBody, {
    status: response.status,
    headers: {
      "content-type": contentType,
    },
  });
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const response = await callBackend("POST", body);

  if (!response.ok) {
    const errorText = await response.text();
    return new NextResponse(errorText, {
      status: response.status,
      headers: {
        "content-type": "application/json",
      },
    });
  }

  if (response.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const responseBody = await response.arrayBuffer();
  const contentType = response.headers.get("content-type") || "application/json";

  return new NextResponse(responseBody, {
    status: response.status,
    headers: {
      "content-type": contentType,
    },
  });
}
