import {NextResponse} from "next/server";
import prismadb from "@/lib/prismadb";

export const dynamic = 'force-dynamic'
export async function GET() {
    try {
        const kKey = await prismadb.template.findFirst({where: {kId: 1}})

        if (kKey === null) {
            return NextResponse.json(
                {result: false, reason: 'No API key found', error: 'API_KEY_NOT_FOUND'},
                {status: 404}
            );
        }

        const res = await fetch("https://api.cloudflare.com/client/v4/zones", {
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + kKey.kKey,
            },
            cache: "no-store"
        });

        if (!res.ok) {
            console.error(`Cloudflare API error: ${res.status} ${res.statusText}`);
            return NextResponse.json(
                {result: false, reason: 'Failed to fetch zones from Cloudflare', error: 'CLOUDFLARE_API_ERROR'},
                {status: res.status}
            );
        }

        const data = await res.json();

        if (!data.result || !Array.isArray(data.result)) {
            return NextResponse.json(
                {result: false, reason: 'Invalid response from Cloudflare API', error: 'INVALID_RESPONSE'},
                {status: 500}
            );
        }

        const extractedData = data.result.map((item: { id: any; name: any }) => {
            return {
                id: item.id,
                name: item.name,
            };
        });

        return NextResponse.json(extractedData);
    } catch (err) {
        console.error('Error fetching zones:', err);
        return NextResponse.json(
            {result: false, reason: 'Internal server error', error: 'INTERNAL_ERROR'},
            {status: 500}
        );
    }
}
