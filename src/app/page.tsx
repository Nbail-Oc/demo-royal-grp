import { existsSync } from "node:fs";
import { join } from "node:path";
import { ProjectExperience } from "../components/project-experience";
import { project } from "../project";

export default async function Home({ searchParams }: { searchParams: Promise<{ tower?: string; floor?: string; explore?: string }> }) {
  const params = await searchParams;
  const videoSrc = process.env.ROYAL_ESTATE_INTRO_URL?.trim() ||
    (existsSync(join(process.cwd(), "public", project.media.video)) ? project.media.video : undefined);
  const logo = existsSync(join(process.cwd(), "public", project.media.logo))
    ? project.media.logo
    : undefined;
  const titleFont = ["/fonts/higuen.woff2", "/fonts/higuen.otf"].find((file) =>
    existsSync(join(process.cwd(), "public", file)),
  );

  return (
    <>
      {titleFont && (
        <style>{`@font-face { font-family: "Higuen Elegant Serif"; src: url("${titleFont}") format("${titleFont.endsWith(".woff2") ? "woff2" : "opentype"}"); font-display: swap; font-weight: 500; }`}</style>
      )}
      <ProjectExperience videoSrc={videoSrc} logo={logo} openOverview={params.explore === "1"} returnFloor={params.tower === "B" ? params.floor ?? "" : undefined} />
    </>
  );
}
