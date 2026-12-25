import { MockExamPage, mockMetadata } from "@/components/mock-exam-page";

export const metadata = mockMetadata("A1");

export default function Page() {
  return <MockExamPage level="A1" />;
}
