export default function settleExtension(pi) {
    pi.registerCommand("wait-for-extension-settle", {
        handler: async () => {
            await new Promise((resolve) => setTimeout(resolve, 100));
        },
    });
}
