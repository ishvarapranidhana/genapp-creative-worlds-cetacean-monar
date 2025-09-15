
const localTextures = [
    'https://picsum.photos/seed/texture1/1024/1024',
    'https://picsum.photos/seed/texture2/1024/1024',
    'https://picsum.photos/seed/texture3/1024/1024',
    'https://picsum.photos/seed/texture4/1024/1024',
];

let selectedTexture: string | null = null;

export const getRandomTexture = (): string | null => {
    if (typeof window === 'undefined') {
        return null;
    }
    if (!selectedTexture) {
        selectedTexture = localTextures[Math.floor(Math.random() * localTextures.length)];
    }
    return selectedTexture;
};
