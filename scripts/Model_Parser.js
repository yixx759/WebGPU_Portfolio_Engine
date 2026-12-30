import { parce_obj_file_no_vt, parceObjFile } from './Obj_Parser.js';
import * as helper from './Helper_Funcs.js';
import * as render from './Render.js';
import assert ,{ assert_no_NaN_array } from './Assert.js';
import { game_object } from './Object_Info_Struct.js';

let size_of_array = 0;
let last_index = 0;

export let length_of_models = [];
export let start_index = [];

export async function add_model_to_anim_array(model_name, Model_Array)
{
    const Decoded_Obj_Data = await parce_obj_file_no_vt(model_name);

    const Verticies_From_Obj = helper.get_vertex_buffer_from_decoded_obj_no_vt(Decoded_Obj_Data);

    const last_index = Verticies_From_Obj.length;

    for (let i = 0; i < Verticies_From_Obj.length; i++)
    {
        Model_Array.push(Verticies_From_Obj[i]);
    }

    return last_index 
}

export async function add_model_to_array(model_name, Model_Array)
{
    const Decoded_Obj_Data = await parceObjFile(model_name);

    const Verticies_From_Obj = helper.get_vertex_buffer_from_decoded_obj(Decoded_Obj_Data);

    length_of_models[size_of_array] = Verticies_From_Obj.length;
    start_index[size_of_array] = last_index;
    last_index += Verticies_From_Obj.byteLength; 

    Model_Array.push(Verticies_From_Obj);
    ++size_of_array;

    return size_of_array - 1;
}

export function total_bytes_of_models(Model_Array)
{
  assert(arguments.length == 1, "Wrong arguments");
  assert(Model_Array[0] instanceof Float32Array, "Non game object in array");
  assert(Model_Array.length === length_of_models.length, "more or less models than length of models");

  let total_bytes = 0;

  for (let i = 0; i < length_of_models.length; i++)
  {
      total_bytes += Model_Array[i].byteLength;
  }

  return total_bytes;
}

export function get_max_verts(Model_Array)
{

 let max_verts = -1;

  for (let i = 0; i < Model_Array.length; i++)
  {
    if (Model_Array[i].byteLength > max_verts)
    {
      max_verts = Model_Array[i].byteLength;
    }
  }

  if (render.DEBUG_LOGS && max_verts == -1)
  {
    console.log("Broke final lenght of max verts: -1");
  }

  max_verts = helper.align(max_verts, 4);

  return max_verts
}

export async function add_texture(device, file_name, texture_array)
{
    const source = await helper.load_image_bitmap(file_name);

    const texture = device.createTexture({
    label: file_name,
    format: 'rgba8unorm',
    size: [source.width, source.height],
    usage: GPUTextureUsage.TEXTURE_BINDING |
            GPUTextureUsage.COPY_DST |
            GPUTextureUsage.RENDER_ATTACHMENT,
    });

    device.queue.copyExternalImageToTexture(
        {source: source, flipY: true},
        {texture: texture},
        {width: source.width, height: source.height},
    );

    texture_array.push(texture)
}