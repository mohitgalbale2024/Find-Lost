import { pipeline, RawImage, env } from '@xenova/transformers';

env.allowLocalModels = false;

async function test() {
  try {
    const extractor = await pipeline('image-feature-extraction', 'Xenova/clip-vit-base-patch32');
    
    // Create a 1x1 white pixel JPEG data URI
    const dataUri = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

    
    const base64Data = dataUri.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const blob = new Blob([buffer], { type: 'image/jpeg' });

    const image = await RawImage.fromBlob(blob);
    const rgbImage = image.channels !== 3 ? image.convert(3) : image;
    
    const output = await extractor(rgbImage);
    console.log("Output shape:", output.dims);
    console.log("Vector slice:", Array.from(output.data).slice(0, 5));
  } catch (err) {
    console.error("Error:", err);
  }
}

test();
