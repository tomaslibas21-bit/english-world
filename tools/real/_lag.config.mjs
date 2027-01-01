const { default: game } = await import("../../vite.config.ts");
const c = typeof game === "function" ? await game({ command: "build", mode: "production" }) : game;
export default { ...c, publicDir: false, build: { ...c.build, minify: !process.env.PLAIN } };
