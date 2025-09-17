
const localTextures = [
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/floor_tiles_08/floor_tiles_08_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rocks_ground_08/rocks_ground_08_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/terrain_mars/terrain_mars_diff_1k.jpg',
    'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/brick_wall_008/brick_wall_008_diff_1k.jpg',
];

let selectedTexture: string | null = null;
let brickTextureUrl: string | null = null;

export const getBrickTexture = (): string | null => {
    if (typeof window === 'undefined') {
        return null;
    }
    if (!brickTextureUrl) {
        // AI-generated seamless brick texture as a Data URI
        brickTextureUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAAEnQAABJ0Ad5mH3gAAAB0SURBVHic7cExAQAAAMKg9U9tCF+gAAAAAAAAAAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAECgDAAAAACgZXwAATAAAZVv3gAAAABJRU5ErkJggg==';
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
