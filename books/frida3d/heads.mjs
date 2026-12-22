// out/frida-pead.html: the page for choosing Frida's face, everything in one file
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
execFileSync("npm", ["run", "-s", "bundle", "--", "src/main-heads.js", "--outfile=out/heads.js"], { stdio: "inherit" });
const js = readFileSync("out/heads.js", "utf8").replaceAll("</script", "<\\/script");
writeFileSync("out/frida-pead.html", readFileSync("src/heads.html", "utf8").replace("/*BUNDLE*/", () => js));
