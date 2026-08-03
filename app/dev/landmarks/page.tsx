import { notFound } from "next/navigation";
import LandmarkSheet from "@/components/LandmarkSheet";

/** 개발 전용. 프로덕션 빌드에는 내용이 나가지 않는다. */
export default function LandmarkSheetPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <LandmarkSheet />;
}
