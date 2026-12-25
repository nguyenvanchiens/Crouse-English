import { MockExamPage, mockMetadata } from "@/components/mock-exam-page";

export const metadata = mockMetadata("C1");

export default function Page() {
  return <MockExamPage level="C1" />;
}
