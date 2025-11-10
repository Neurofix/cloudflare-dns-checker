import dns from "dns";
import { NextResponse } from "next/server";
import isIPInRanges from "@/app/Functions/VerifyIpRange";

export const dynamic = 'force-dynamic'

type DnsResolveFunction = (hostname: string, callback: (err: NodeJS.ErrnoException | null, addresses: string[]) => void) => void;

async function resolveDns(type: string, domain: string): Promise<string[]> {
  return new Promise<string[]>((resolve, reject) => {
    let dnsFunction: DnsResolveFunction;

    // Support different DNS record types
    switch (type.toUpperCase()) {
      case "A":
        dnsFunction = dns.resolve4;
        break;
      case "AAAA":
        dnsFunction = dns.resolve6;
        break;
      case "CNAME":
        dnsFunction = dns.resolveCname as DnsResolveFunction;
        break;
      default:
        return reject(new Error(`Unsupported DNS type: ${type}`));
    }

    dnsFunction(domain, (err, outputAddresses) => {
      if (err) {
        reject(new Error(`DNS resolution error: ${err.message}`));
      } else {
        resolve(outputAddresses);
      }
    });
  });
}

export async function GET(
  request: Request,
  context: { params: { type: string; domain: string } },
) {
  try {
    const { type, domain } = context.params;

    // Validate required parameters
    if (!type || !domain) {
      return NextResponse.json(
        {
          status: 400,
          error: "Missing type or domain",
        },
        { status: 400 }
      );
    }

    // Validate DNS type
    const validTypes = ["A", "AAAA", "CNAME"];
    if (!validTypes.includes(type.toUpperCase())) {
      return NextResponse.json(
        {
          status: 400,
          error: `Invalid DNS type. Supported types: ${validTypes.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Validate domain format (basic check)
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!domainRegex.test(domain)) {
      return NextResponse.json(
        {
          status: 400,
          error: "Invalid domain format",
        },
        { status: 400 }
      );
    }

    const addresses: string[] = await resolveDns(type, domain);

    const cfIp: boolean[] = addresses.map((ip) => isIPInRanges(ip));

    return NextResponse.json({ status: 200, type, domain, addresses, cfIp });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "An error occurred";
    console.error(`DNS lookup failed for ${context.params.domain}:`, errorMessage);
    return NextResponse.json(
      { status: 400, error: errorMessage },
      { status: 400 }
    );
  }
}
