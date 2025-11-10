"use client";

import React, {useEffect, useState} from "react";
import SidebarItem from "@/app/(site)/components/Sidebar/SidebarItem";
import Loading from "@/app/loading";
import Link from "next/link";

interface DomainItemProps {
    id: string;
    name: string;
}

const Sidebar = () => {
    const [DomainList, setDomainList] = useState<DomainItemProps[]>([
        {id: "a", name: "a"},
    ]);
    const [loading, setLoading] = useState(true);
    const [needApi, setNeedApi] = useState<boolean>(false);

    const GetDomainList = async () => {
        try {
            const response = await fetch("/api/zones");
            const data = await response.json();

            if (!response.ok) {
                console.error('Failed to fetch domains:', data);
                setNeedApi(true);
                setDomainList([]);
            } else if (Array.isArray(data)) {
                setDomainList(data);
            } else {
                setNeedApi(true);
                setDomainList([]);
            }
        } catch (error) {
            console.error('Error fetching domain list:', error);
            setNeedApi(true);
            setDomainList([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        GetDomainList();
    }, []);
    return (
        <div>
            <div>
                <div className="select-none flex flex-col gap-2 border-r-[1px] h-full">
                    <div className="px-4 mt-4 mb-2 font-bold">CloudFlare DNS Checker</div>
                    {loading ? (
                        <Loading/>
                    ) : needApi ? (
                        <div
                            className={"flex justify-center items-center text-center h-full"}
                        >
                            <div>Please Check Api Key</div>
                        </div>
                    ) : Array.isArray(DomainList) && DomainList.length > 0 ? (
                        DomainList.map((data) => (
                            <Link key={data.id} href={`/domain/${data.id}/`}>
                                <SidebarItem text={data.name}/>
                            </Link>
                        ))
                    ) : (
                        <div
                            className={"flex justify-center items-center text-center h-full"}
                        >
                            <div>Please Check Api Key</div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
