import * as object_info from './Object_Info_Struct.js'
import { get_object_half } from './Render.js'
import * as helper from './Helper_Funcs.js'

const SIZE_OF_OBJECT_NUMBER = object_info.BYTES_OF_INT_8;
const SIZE_OF_END_PATTERN = object_info.BYTES_OF_INT_8;
const SIZE_OF_COEFFS = 16 * 3 * object_info.BYTES_OF_FLOAT_32;
const SIZE_OF_INIT_PATTERN_AND_VERISON = 2 * object_info.BYTES_OF_INT_8;
const VERSION = 1;

function add_int8(value, view, offset)
{
    view.setInt8(offset, value);

    return object_info.BYTES_OF_INT_8;
}

function add_float32(value, view, offset)
{
    view.setFloat32(offset, value);

    return object_info.BYTES_OF_FLOAT_32;
}

function add_vector3(values, view, offset)
{
    for (let i = 0; i < 3; i++)
    {
        view.setFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, values[i]);
    }

    return object_info.BYTES_OF_VECTOR3;
}

function add_vector4(values, view, offset)
{
    for (let i = 0; i < 4; i++)
    {
        view.setFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, values[i]);
    }

    return object_info.BYTES_OF_VECTOR4;
}

function add_matrix(values, view, offset)
{

    for (let i = 0; i < 16; i++)
    {
        view.setFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, values[i]);
    }

    return object_info.BYTES_OF_MATRIX;
}

function add_sh_matrix(values, view, offset)
{

    for (let i = 0; i < 16 * 3; i++)
    {
        view.setFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, values[i]);
    }

    return object_info.BYTES_OF_MATRIX * 3;
}

function load_int8(view, offset)
{
    // Use get
    let value = view.getInt8(offset, false);

    return value;
}

function load_float32(view, offset)
{
    let value = view.getFloat32(offset, false);

    return value;
}

function load_vector3_into(array, view, offset)
{
    for (let i = 0; i < 3; i++)
    {
        array[i] = view.getFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, false);
    }

    return array;
}

function load_vector4_into(array, view, offset)
{
    for (let i = 0; i < 4; i++)
    {
        array[i] = view.getFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, false);
    }

    return array;
}

function load_matrix_into(matrix, view, offset)
{

    for (let i = 0; i < 16; i++)
    {
        matrix[i] = view.getFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, false);
    }

    return matrix;
}

function load_sh_matrix_into(matrix, view, offset)
{
    console.log("into");

    for (let i = 0; i < 16 * 3; i++)
    {
        matrix[i] = view.getFloat32(offset + i * object_info.BYTES_OF_FLOAT_32, false);
    }

    return matrix;
}

const starting_pattern_bits = 0x11111111

// add an identifier of int8 thats 11111111 then a version number then normal save
// on load if no identifier do old load, then have branching for each version, as updating.
// So will load old save files but can save new verison
export async function save_file(amount_of_objects, game_object_array, player_pos, sh_coeffs, add_object=false, object_to_add=null)
{
    let add_object_true = add_object ? 1 : 0;

    let bit_buffer = new ArrayBuffer(
        SIZE_OF_INIT_PATTERN_AND_VERISON+
        SIZE_OF_OBJECT_NUMBER +
        SIZE_OF_COEFFS +
        object_info.BYTES_OF_VECTOR3 +
        object_info.ALIGNMENT_BYTES_OF_OBJECT * (amount_of_objects + add_object_true)
    );

    let view = new DataView(bit_buffer);

    // Save Objects
    if (amount_of_objects > 255) {
        console.log("ERROR: amount_of_objectsn wasnt given int");
        return -1;
    }

    let offset = 0;
    offset += add_int8(starting_pattern_bits, view, offset);
    offset += add_int8(VERSION, view, offset);
    offset += add_int8(amount_of_objects + add_object_true, view, offset);

    console.log("before load object: ");
    console.log(offset);

    let tmp_go;

    for (let i = 0; i < amount_of_objects; i++)
    {
        console.log(i);
        console.log(game_object_array);
        tmp_go = game_object_array[i];

        console.log(tmp_go);
        console.log(tmp_go.get_model_index());
        // OBJECT_ID is implied by the order

        // OBJECT_MODEL_INDEX
        offset += add_int8(tmp_go.get_model_index(), view, offset);

        // OBJECT_TEXTURE_INDEX
        offset += add_int8(tmp_go.get_texture_index(), view, offset);

        // OBJECT_START_POSITION
        offset += add_vector3(tmp_go.get_position(), view, offset);

        // OBJECT_START_SCALE
        offset += add_float32(tmp_go.get_scale(), view, offset);

        // OBJECT_START_ROTATION
        offset += add_vector4(tmp_go.get_rotation(), view, offset);

        // OBJECT_HALF
        offset += add_vector3(tmp_go.get_half(), view, offset);

        // OBJECT_WORLD_MATRIX
        offset += add_matrix(tmp_go.get_matrix(), view, offset);

        // OBJECT_BRDF_INDEX
        offset += add_int8(tmp_go.get_BRDF_index(), view, offset);

        // OBJECT_BIT_FIELD
        offset += add_int8(tmp_go.get_bit_field(), view, offset);

        // OBJECT_BIT_FIELD
        offset += add_int8(tmp_go.get_patrol_index(), view, offset);

        console.log("offset during: ");
        console.log(offset);
    }

    if (add_object)
    {
        console.log(object_to_add);
        console.log(game_object_array);
        tmp_go = object_to_add;

        console.log(tmp_go);
        console.log(tmp_go.get_model_index());

        // OBJECT_ID is implied by the order

        // OBJECT_MODEL_INDEX
        offset += add_int8(tmp_go.get_model_index(), view, offset);

        // OBJECT_TEXTURE_INDEX
        offset += add_int8(tmp_go.get_texture_index(), view, offset);

        // OBJECT_START_POSITION
        offset += add_vector3(tmp_go.get_position(), view, offset);

        // OBJECT_START_SCALE
        offset += add_float32(tmp_go.get_scale(), view, offset);

        // OBJECT_START_ROTATION
        offset += add_vector4(tmp_go.get_rotation(), view, offset);

        // OBJECT_HALF
        offset += add_vector3(tmp_go.get_half(), view, offset);

        // OBJECT_WORLD_MATRIX
        offset += add_matrix(tmp_go.get_matrix(), view, offset);

        // OBJECT_BRDF_INDEX
        offset += add_int8(tmp_go.get_BRDF_index(), view, offset);

        // OBJECT_BIT_FIELD
        offset += add_int8(tmp_go.get_bit_field(), view, offset);
        
        // OBJECT_BIT_FIELD
        offset += add_int8(tmp_go.get_patrol_index(), view, offset);

        console.log("offset during: ");
        console.log(offset);
    }
    
    console.log("offset: ");
    console.log(offset);
    // TO DO: Player pos do later fix size of thing
    offset += add_vector3(player_pos, view, offset);
    console.log("Player pos saved at: ");
    console.log(player_pos);

    // TO DO: Split into own file as probes could be varibale number
    // TO DO: Probe in editor mode
    // Save SH

    console.log("saved");
    console.log(sh_coeffs);
    offset += add_sh_matrix(sh_coeffs, view, offset);
    
    // Can use save matrix for this x 3

    const handle = await window.showSaveFilePicker({
    suggestedName: "object.bin",
    types: [{
      description: "Binary file",
      accept: { "application/octet-stream": [".bin"] }
    }]
    });

   const writable = await handle.createWritable();
   await writable.write(bit_buffer);
   await writable.close();

    // const blob = new Blob([bit_buffer], {
    // type: "application/octet-stream"
    // });

    // const url = URL.createObjectURL(blob);

    // const a = document.createElement("a");
    // a.href = url;
    // a.download = "object.bin";
    // a.click();
}

export async function load_file(game_object_array, cam_pos, coeffs)
{
    const response = await fetch("resources/saves/object.bin");
    const buffer = await response.arrayBuffer();
    const view = new DataView(buffer);

    let offset = 0;
    let amount_of_objects;
    let version;

    const starting_patern = load_int8(view, offset);
    offset += object_info.BYTES_OF_INT_8;
    
    if(starting_patern === starting_pattern_bits)
    {
        version = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;

        // Load how many objects
        amount_of_objects = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
    }
    else
    {
        amount_of_objects = starting_patern;   
        console.log("Amount: " + amount_of_objects);
    }
    
    object_info.init_object_arrays(amount_of_objects +  1);

    console.log("before load object: ");
    console.log(offset);

    if (starting_patern === starting_pattern_bits )
    {
        offset = load_objects(amount_of_objects, game_object_array, offset, view, version)
    }
    else
    {
        // Load Objects
        offset = load_objects_old(amount_of_objects, game_object_array, offset, view);
    }
    
    // Load Player Position
    offset = load_player(cam_pos, offset, view);

    offset = load_sh(coeffs, offset, view);
    console.log("Coeff");
    console.log(coeffs);

    // Load functions reverse of save functions
    // appen to game object array
    // later take in SH and Player split into funcs

    return amount_of_objects;
}

function load_sh(coeffs, offset, view)
{
    load_sh_matrix_into(coeffs, view, offset);
    offset += object_info.BYTES_OF_MATRIX * 3;

    return offset;
}

function load_player(cam_pos, offset, view)
{
    load_vector3_into(cam_pos, view, offset);
    offset += object_info.BYTES_OF_VECTOR3;

    return  offset;
}

function load_objects(amount_of_objects, game_object_array, offset, view, version)
{
     // return offset

     let tmp_pos = new Float32Array(3);
     let tmp_rot = new Float32Array(4);
     let tmp_half = new Float32Array(3);
     let tmp_mat = new Float32Array(16);

     for (let i = 0; i < amount_of_objects; i++)
     {  
        // OBJECT_ID is implied by the order

        // OBJECT_MODEL_INDEX
        let model_index = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("Model: " + model_index);

        // OBJECT_TEXTURE_INDEX
        let texture_index = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("texture_index: " + texture_index);
        
        // OBJECT_START_POSITION
        load_vector4_into(tmp_pos, view, offset);
        offset += object_info.BYTES_OF_VECTOR4;
        console.log("tmp_pos: " + tmp_pos);

        // OBJECT_START_SCALE
        let scale = load_float32(view, offset);
        offset += object_info.BYTES_OF_FLOAT_32;
        console.log("scale: " + scale);

        // OBJECT_START_ROTATION
        load_vector3_into(tmp_rot, view, offset);
        offset += object_info.BYTES_OF_VECTOR3;
        console.log("tmp_rot: " + tmp_rot);

        // OBJECT_HALF
        load_vector3_into(tmp_half, view, offset);
        offset += object_info.BYTES_OF_VECTOR3;
        console.log("tmp_half: " + tmp_half);

        // OBJECT_WORLD_MATRIX
        load_matrix_into(tmp_mat, view, offset);
        offset += object_info.BYTES_OF_MATRIX;
        console.log("tmp_mat: " + tmp_mat);

        // OBJECT_BRDF_INDEX
        let brdf = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("brdf: " + brdf);
        
        let bit_field = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("Bit Field: " + bit_field)

        let patrol_index = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("patrol index: " + patrol_index)

        const tmp_obj = new object_info.game_object(i, model_index, texture_index, tmp_pos, scale, tmp_rot, tmp_half, tmp_mat, brdf, bit_field, patrol_index);
    
        game_object_array.push(tmp_obj);
    }
     
    return offset;
}


function load_objects_old(amount_of_objects, game_object_array, offset, view)
{
     // return offset

     let tmp_pos = new Float32Array(3);
     let tmp_rot = new Float32Array(3);
     let tmp_half = new Float32Array(3);
     let tmp_mat = new Float32Array(16);

     for (let i = 0; i < amount_of_objects; i++)
     {  
        // OBJECT_ID is implied by the order

        // OBJECT_MODEL_INDEX
        let model_index = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("Model: " + model_index);

        // OBJECT_TEXTURE_INDEX
        let texture_index = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("texture_index: " + texture_index);
        
        // OBJECT_START_POSITION
        load_vector3_into(tmp_pos, view, offset);
        offset += object_info.BYTES_OF_VECTOR3;
        console.log("tmp_pos: " + tmp_pos);

        // OBJECT_START_SCALE
        let scale = load_float32(view, offset);
        offset += object_info.BYTES_OF_FLOAT_32;
        console.log("scale: " + scale);

        // OBJECT_START_ROTATION
        load_vector3_into(tmp_rot, view, offset);
        offset += object_info.BYTES_OF_VECTOR3;
        console.log("tmp_rot: " + tmp_rot);

        const tmp_qut_rot = helper.euler_to_quaternion(tmp_rot);

        // OBJECT_HALF
        load_vector3_into(tmp_half, view, offset);
        offset += object_info.BYTES_OF_VECTOR3;
        console.log("tmp_half: " + tmp_half);

        // OBJECT_WORLD_MATRIX
        load_matrix_into(tmp_mat, view, offset);
        offset += object_info.BYTES_OF_MATRIX;
        console.log("tmp_mat: " + tmp_mat);

        // OBJECT_BRDF_INDEX
        let brdf = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("brdf: " + brdf);
        
        let bit_field = load_int8(view, offset);
        offset += object_info.BYTES_OF_INT_8;
        console.log("Bit Field: " + bit_field)

        let tmp_obj;

        if (!object_info.NEW_ELEMENT_JUST_ADDED)
        {
            let patrol_index = load_int8(view, offset);
            offset += object_info.BYTES_OF_INT_8;
            console.log("patrol index: " + patrol_index)

            tmp_obj = new object_info.game_object(i, model_index, texture_index, tmp_pos, scale, tmp_qut_rot, tmp_half, tmp_mat, brdf, bit_field, patrol_index);
        }
        else    
        {
            console.log(model_index); 
            tmp_obj = new object_info.game_object(i, model_index, texture_index, tmp_pos, scale, tmp_qut_rot, tmp_half, tmp_mat, brdf, bit_field, 0);
        }

        game_object_array.push(tmp_obj);
    }
     
    return offset;
}