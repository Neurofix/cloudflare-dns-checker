import {NextResponse} from "next/server";
import prismadb from "@/lib/prismadb";

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const apiKey = body.apiKey;

        if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
            return NextResponse.json(
                {result: 'error', message: 'Invalid API key'},
                {status: 400}
            );
        }

        const result = await prismadb.template.findFirst({})
        if (result === null) {
            await prismadb.template.create({
                data: {kKey: apiKey}
            })
            return NextResponse.json({result: 'created'});
        } else {
            await prismadb.template.update({
                where: {kId: 1},
                data: {kKey: apiKey}
            })
            return NextResponse.json({result: 'updated'});
        }
    } catch (error) {
        console.error('Error saving API key:', error);
        return NextResponse.json(
            {result: 'error', message: 'Failed to save API key'},
            {status: 500}
        );
    }
}
