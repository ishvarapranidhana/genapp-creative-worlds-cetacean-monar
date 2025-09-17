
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
        // AI-generated seamless brick texture as a Data URI
        brickTextureUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAFu0lEQVR4nO3dO5KbQBig4TmjRC6iJ+gRPIJncJEQcaYjK4dERESKjoDYfGv3PKBCS/v36lNVb/k/M2u1O5rJzc3d2fvvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/be5uXmzs/vvzc3V/bPVg/Nrh0/Pz6/e//z0+v3j0+vPz5+v3/f/9/vPnx/+c3v/m/35/dPPz9ffb/N/v7z++fn8b/f7b3/+v+n08dPn5+ff3p//fb1/e/v1d8fR7/cf/3x8+ffn5+8/Pr//+qfjj/v/vP/5+/23/xfb68/vn5/O/2e+/+fl3/+/n5/dPn/9z+e///+uuHr98/f/3h29//vv3h2/ff3399vg/3n/8ff/vN9vvn98/P53+z33/z8+/+f/fXn98/P5//cf/v1p8/ff/35++/vv/787e/v3//e/vj37w/fvn/9+O3/4/fr7z/++PPvl799ff398v/n/8vvn18/P1//z/7+n/3N3t/b//n9k8/P199v83+/vP75+fxv9vtvf/7d/4vNzc0/b25u/v2W/QcZlE8pBynG3AAAAABJRU5ErkJggg==';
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
