const localTextures = [
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/floor_tiles_08/floor_tiles_08_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rocks_ground_08/rocks_ground_08_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/terrain_mars/terrain_mars_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/brick_wall_008/brick_wall_008_diff_1k.jpg',
];

let selectedTexture: string | null = null;
let brickTexture: string | null = null;

export const getBrickTexture = (): string | null => {
    if (typeof window === 'undefined') {
        return null;
    }
    if (!brickTexture) {
        brickTexture = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/brick_wall_008/brick_wall_008_diff_1k.jpg';
    }
    return brickTexture;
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
