import { MockExamPage, mockMetadata } from "@/components/mock-exam-page";

export const metadata = mockMetadata("B2");

export default function Page() {
  return <MockExamPage level="B2" />;
}
