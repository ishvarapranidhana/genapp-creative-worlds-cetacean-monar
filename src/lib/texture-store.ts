
const localTextures = [
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/floor_tiles_08/floor_tiles_08_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rocks_ground_08/rocks_ground_08_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/terrain_mars/terrain_mars_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/aerated_concrete/aerated_concrete_diff_1k.jpg',
];

let selectedTexture: string | null = null;
let brickTextureUrl: string | null = null;

export const getBrickTexture = (): string | null => {
    if (typeof window === 'undefined') {
        return null;
    }
    if (!brickTextureUrl) {
        brickTextureUrl = 'https://upload.wikimedia.org/wikipedia/commons/d/d1/Brick_wall_close-up_view.jpg';
    }
    return brickTextureUrl;
}

export const getRandomTexture = (): string | null => {
    if (typeof window === 'undefined') {
        return null;
    }
    if (!selectedTexture) {
        selectedTexture = localTextures[Math.floor(Math.random() * localTextures.length)];
    }
    return selectedTexture;
};
