"use client";
import { URL_API } from "@/lib/fetcher";
import useSWR from "swr";
import RoleAdd from "./components/RoleAdd";
import RoleTable from "./components/RoleTable";

const Page = () => {
  const { data } = useSWR(`${URL_API}/api/role`);

  return (
    <div className="bg-white p-5  rounded-xl">
      <div className="flex justify-end mb-5 mr-7">
        {" "}
        <RoleAdd />
      </div>
      <RoleTable roles={data ?? []} />
    </div>
  );
};

export default Page;
