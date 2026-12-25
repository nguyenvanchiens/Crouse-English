import { MockExamPage, mockMetadata } from "@/components/mock-exam-page";

export const metadata = mockMetadata("B1");

export default function Page() {
  return <MockExamPage level="B1" />;
}
