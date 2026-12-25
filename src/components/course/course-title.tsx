/** A course's title: on two lines it breaks after its "Tiếng Anh A1:", neither half is torn. */
export function CourseTitle({ title }: { title: string }) {
  const at = title.indexOf(": ") + 1;
  if (at === 0) return title;
  return (
    <>
      <span className="whitespace-nowrap">{title.slice(0, at)}</span> <span className="inline-block">{title.slice(at + 1)}</span>
    </>
  );
}
