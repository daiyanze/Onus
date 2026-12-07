// The one helper of a suite's harness that the bench uses: grade two times.
export async function gradeTwice(grade, dir) {
  const first = await grade(dir);
  const second = await grade(dir);
  const again = new Map(second.requirements.map((r) => [r.id, r.actual]));
  let stable = true;
  const requirements = first.requirements.map((r) => {
    if (again.get(r.id) === r.actual) return r;
    stable = false;
    return { ...r, actual: "unstable" };
  });
  return { ...first, requirements, stable };
}
