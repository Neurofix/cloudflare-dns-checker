import {NextResponse} from "next/server";
import prismadb from "@/lib/prismadb";

export const dynamic = 'force-dynamic'

const ALLOWED_RECORD_TYPES = ["CNAME", "A", "AAAA"];

export async function GET(
    request: Request,
    {params}: { params: { zone_identifier: string } },
) {
    try {
        // Validate zone_identifier format (Cloudflare zone IDs are 32 character hex strings)
        const zoneIdRegex = /^[a-f0-9]{32}$/i;
        if (!params.zone_identifier || !zoneIdRegex.test(params.zone_identifier)) {
            return NextResponse.json(
                {result: false, reason: 'Invalid zone identifier format', error: 'INVALID_ZONE_ID'},
                {status: 400}
            );
        }

        const key = await prismadb.template.findFirst({where: {kId: 1}})

        if (key === null) {
            return NextResponse.json(
                {result: false, reason: 'No API key found', error: 'API_KEY_NOT_FOUND'},
                {status: 404}
            );
        }

        const res = await fetch(
            `https://api.cloudflare.com/client/v4/zones/${params.zone_identifier}/dns_records`,
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + key.kKey,
                },
                cache: "no-store"
            },
        );

        if (!res.ok) {
            console.error(`Cloudflare API error: ${res.status} ${res.statusText}`);
            return NextResponse.json(
                {result: false, reason: 'Failed to fetch DNS records from Cloudflare', error: 'CLOUDFLARE_API_ERROR'},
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

        const filteredData = data.result.filter(
            (item: { type: string }) => ALLOWED_RECORD_TYPES.includes(item.type)
        );

        const extractedData = filteredData.map(
            (item: { name: any; type: any; content: any }) => {
                if (item.content.toString().includes("cfargotunnel.com"))
                    item.content = "cfargotunnel.com";

                return {
                    name: item.name,
                    type: item.type,
                    content: item.content,
                };
            },
        );

        return NextResponse.json(extractedData);
    } catch (err) {
        console.error('Error fetching DNS records:', err);
        return NextResponse.json(
            {result: false, reason: 'Internal server error', error: 'INTERNAL_ERROR'},
            {status: 500}
        );
    }
}
