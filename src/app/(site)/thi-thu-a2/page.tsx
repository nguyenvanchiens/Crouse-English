import { MockExamPage, mockMetadata } from "@/components/mock-exam-page";

export const metadata = mockMetadata("A2");

export default function Page() {
  return <MockExamPage level="A2" />;
}
