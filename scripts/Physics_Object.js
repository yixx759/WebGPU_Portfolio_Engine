import * as helper from './Helper_Funcs.js';
import * as render from './Render.js';
import assert, { assert_no_NaN_array } from './Assert.js';
import * as BRDF_configs from './BRDF_Configs.js';
import * as time_step from './Time_Step.js'
import * as object_info from './Object_Info_Struct.js'
import { cam_pos } from './Controls.js';
import { constrained_ray_AABB_intersection, ray } from './Collider_Funcs.js';


// Data type size
// refrence: https://www.w3schools.com/js/js_datatypes.asp
export const AMOUNT_OF_PHYSICS_OBJECTS = 8;

export const PHYSICS_BIND_GROUPS = new Array(AMOUNT_OF_PHYSICS_OBJECTS);
export let PHYSICS_MATS = null;

const GRAVITY_PHYSICS_OBJECTS = new Float32Array([0,-13,0]);

export const physics_objects = new Array(AMOUNT_OF_PHYSICS_OBJECTS).fill(null);

// TO DO: PUT ME IN TIME STEP and Change other isntance to max
const TEST_MAX_ACCEL = 50;

const BASIC_DAMPING = 0.99;

export const BYTES_OF_FLOAT_16 = 16 / 8;
export const BYTES_OF_FLOAT_32 = 32 / 8;
export const BYTES_OF_FLOAT_64 = 64 / 8;

export const BYTES_OF_INT_8 = 8 / 8;
export const BYTES_OF_INT_16 = 16 / 8;
export const BYTES_OF_INT_32 = 32 / 8;

export const BYTES_OF_VECTOR3 = BYTES_OF_FLOAT_32 * 3;
export const BYTES_OF_VECTOR4 = BYTES_OF_FLOAT_32 * 4;
export const BYTES_OF_MATRIX = BYTES_OF_FLOAT_32 * 4 * 4;

const OFFSET_TRANSFROM_SCALE = 3;
const OFFSET_TRANSFROM_ROTATION = 4;

export const VERTEX_INDEX_CUBE = 0;
export const VERTEX_INDEX_BUNNY = 1;

const ALIGHNMENT_NUMBER = 64

export let ALIGNMENT_BYTES_OF_OBJECT = -1;
export const SIZE_OF_BRDF_PARAMS_BYTES = 256; // 11 * objectInfo.BYTES_OF_FLOAT_32;

let object_array;
let transform_array;
let index_array;

export const NEW_ELEMENT_JUST_ADDED = false; 

const AMOUNT_OF_ELEMENTS = 14;
let OFFSET_INTO_ELEMENT = new Int16Array(AMOUNT_OF_ELEMENTS);

function add_int8_element(index)
{
  index = helper.align(index + BYTES_OF_INT_8, BYTES_OF_FLOAT_32)

  return index
}

function add_float32_element(index)
{
  index = index + BYTES_OF_FLOAT_32

  return index
}

function add_vector3_element(index)
{
  index = helper.align(index + BYTES_OF_VECTOR3, BYTES_OF_FLOAT_32)

  return index
}

function add_vector4_element(index)
{
  index = helper.align(index + BYTES_OF_VECTOR4, BYTES_OF_FLOAT_32)

  return index
}

function add_matrix_element(index)
{
  index = helper.align(index + BYTES_OF_MATRIX, BYTES_OF_FLOAT_32)

  return index
}

// TO DO: Generalize this

let INDEX_OFFSET_INTO_VERTEX_INDEX = 0;
let INDEX_OFFSET_INTO_TEXTURE_INDEX = 1;
let INDEX_OFFSET_INTO_POSITION = 2;
let INDEX_OFFSET_INTO_SCALE = 3;
let INDEX_OFFSET_INTO_ROTATION = 4;
let INDEX_OFFSET_INTO_MATRIX = 5;
let INDEX_OFFSET_INTO_DIRTY_BIT = 6;
let INDEX_OFFSET_INTO_BRDF_PARAMS = 7;
let INDEX_OFFSET_INTO_VELOCITY = 8;
let INDEX_OFFSET_INTO_MASS = 9;
let INDEX_OFFSET_INTO_FORCE = 10;
let INDEX_OFFSET_INTO_IS_ACTIVE_FLAG = 11;
let INDEX_OFFSET_INTO_PARENT_MATRIX = 12;

function add_element_to_struct(nu_index, offset)
{ 
  OFFSET_INTO_ELEMENT[offset] = nu_index;
  return OFFSET_INTO_ELEMENT[offset];
}

export function init_physics_arrays()
{
  (AMOUNT_OF_PHYSICS_OBJECTS < OFFSET_INTO_ELEMENT.length) ? console.log("OFFSET ELEMENT ARRAY NOT BIG ENOUGH") : console.log("srart of init object array");

  let prev = 0;
  OFFSET_INTO_ELEMENT[INDEX_OFFSET_INTO_VERTEX_INDEX] = prev;

  // NOTE: You add the element that si the size of previous property eg add float 32 on rotaiton ebcause prev was scale
  // TO DO: FIX ABOVE SEEMS DUMB

  prev = add_element_to_struct(add_int8_element(prev), INDEX_OFFSET_INTO_TEXTURE_INDEX);

  prev = add_element_to_struct(add_int8_element(prev), INDEX_OFFSET_INTO_POSITION);

  prev = add_element_to_struct(add_vector3_element(prev), INDEX_OFFSET_INTO_SCALE);

  prev = add_element_to_struct(add_float32_element(prev), INDEX_OFFSET_INTO_ROTATION);

  prev = add_element_to_struct(add_vector3_element(prev), INDEX_OFFSET_INTO_MATRIX);

  prev = add_element_to_struct(add_matrix_element(prev), INDEX_OFFSET_INTO_DIRTY_BIT);

  prev = add_element_to_struct(add_int8_element(prev), INDEX_OFFSET_INTO_BRDF_PARAMS);

  prev = add_element_to_struct(add_int8_element(prev), INDEX_OFFSET_INTO_VELOCITY);
  
  prev = add_element_to_struct(add_vector3_element(prev), INDEX_OFFSET_INTO_MASS);

  prev = add_element_to_struct(add_vector3_element(prev), INDEX_OFFSET_INTO_FORCE);

  prev = add_element_to_struct(add_vector3_element(prev), INDEX_OFFSET_INTO_IS_ACTIVE_FLAG);
  
  prev = add_element_to_struct(add_int8_element(prev), INDEX_OFFSET_INTO_PARENT_MATRIX);

  ALIGNMENT_BYTES_OF_OBJECT = helper.align(add_matrix_element(prev), ALIGHNMENT_NUMBER);

  // TO DO: Make true if new element
  // NEW_ELEMENT_JUST_ADDED = true

  object_array = new ArrayBuffer(ALIGNMENT_BYTES_OF_OBJECT * AMOUNT_OF_PHYSICS_OBJECTS);
  transform_array = new Float32Array(object_array);
  index_array = new Int8Array(object_array);

  console.log("Last Index: " + index_array.length);
}

function get_float32_index(base_index, element_index)
{
  return (OFFSET_INTO_ELEMENT[element_index] + base_index) / 4;
}

function get_int8_index(base_index, element_index)
{
  return (OFFSET_INTO_ELEMENT[element_index] + base_index)
}

/* Object structure

* Render Info *
  int8    vertexIndex
  int8    textureIndex

  * Transform *
  vector3 position
  float32    scale
  vector4 rotation Note: Quaternion

  * WORLD MATRIX *
  float32[16] world matrix 

  * Dirty Bit *
  int8 dirty_bit

  // TO DO : STORE EAHC ONE HERE??
  * BRDF Parameters *
  int8 BRDF param index  

  // TO DO: Move me to transfrom
  * Physics *
  vector3 velocity
  float32 mass 
  vector3 force

  int8 is_active_flag

  * Parent MATRIX *
  float32[16] parent matrix 
*/

// TO DO: Optimize me can make this more contigous like in c++
export class physics_object
{
  ID;
  byte_index;
  transform_index;
  BRDF_index;
  dirty_bit;
  matrix_index;
  velocity_field_index;
  mass_index;
  force_index;
  is_active_index;
  parent_matrix_index;

  // Takes input of what number object this is and initialses a new object 
  // With input informaiton.
  constructor(physics_object_id, vertex_index, texture_index, position, scale, rotation, world_matrix, param_array_index, mass)
  {
    // NOTE: Pos rot should be float32array
    // NOTE: Keep alighnment in mind

    // TO DO: Is adding to byte array done in parraleel for diff parts check
 
    let index = physics_object_id * ALIGNMENT_BYTES_OF_OBJECT
    console.log("INDEX: " + index);

    // TO DO: GENERALIZE!
    this.byte_index = index;
    this.transform_index = get_float32_index(index, INDEX_OFFSET_INTO_POSITION);
    this.matrix_index = get_float32_index(index, INDEX_OFFSET_INTO_MATRIX);
    this.dirty_bit = get_int8_index(index, INDEX_OFFSET_INTO_DIRTY_BIT);
    this.BRDF_index = get_int8_index(index, INDEX_OFFSET_INTO_BRDF_PARAMS);
    this.velocity_field_index = get_float32_index(index, INDEX_OFFSET_INTO_VELOCITY);
    this.mass_index = get_float32_index(index, INDEX_OFFSET_INTO_MASS);
    this.force_index = get_float32_index(index, INDEX_OFFSET_INTO_FORCE);
    this.is_active_index = get_int8_index(index, INDEX_OFFSET_INTO_IS_ACTIVE_FLAG);
    this.parent_matrix_index = get_float32_index(index, INDEX_OFFSET_INTO_PARENT_MATRIX);
    this.ID = physics_object_id;

    // TO DO: REPLACE ABOE WITH BELOW?
    // Set vertexIndex
    this.set_int8(get_int8_index(index, INDEX_OFFSET_INTO_VERTEX_INDEX), vertex_index);
    
    console.log("set")
    console.log(this.get_model_index());

    // Set textureIndex
    this.set_int8(get_int8_index(index, INDEX_OFFSET_INTO_TEXTURE_INDEX), texture_index);

    // Set position
    this.set_vector3(get_float32_index(index, INDEX_OFFSET_INTO_POSITION), position);
    
    // Set scale
    this.set_float32(get_float32_index(index, INDEX_OFFSET_INTO_SCALE), scale);

    // Set rotation
    this.set_vector4(get_float32_index(index, INDEX_OFFSET_INTO_ROTATION), rotation);

    // Set Matrix
    this.set_matrix(get_float32_index(index, INDEX_OFFSET_INTO_MATRIX), world_matrix);

    // TO DO: order and pack ints correclty

    // Set Dirty Bit
    this.set_int8(get_int8_index(index, INDEX_OFFSET_INTO_DIRTY_BIT), 1);

    // Set BRDF Params
    this.set_int8(get_int8_index(index, INDEX_OFFSET_INTO_BRDF_PARAMS), param_array_index);

    this.set_vector3(get_float32_index(index, INDEX_OFFSET_INTO_VELOCITY), helper.ZEROS);

    this.set_float32(get_float32_index(index, INDEX_OFFSET_INTO_MASS), mass);
    
    this.set_float32(get_float32_index(index, INDEX_OFFSET_INTO_FORCE), 0);

    this.set_int8(get_int8_index(index, INDEX_OFFSET_INTO_IS_ACTIVE_FLAG), -1);

    // Set Parent Matrix
    this.set_matrix(get_float32_index(index, INDEX_OFFSET_INTO_PARENT_MATRIX), helper.ZEROS_MATRIX);
  }

    // NOTE: Have a view for int8 to pass in.
    get_model_index()
    {
      if (!(index_array instanceof Int8Array)) {
        console.log("ERROR: Get model index wasnt given int8array");
        return -1;
      }

      return index_array[this.byte_index];
    }

    // NOTE: Have a view for int8 to pass in.
    get_texture_index()
    {
      if (!(index_array instanceof Int8Array)) {
        console.log("ERROR: Get texture index wasnt given int8array");
        return -1;
      }

      return index_array[this.byte_index + 1];
    }

    // NOTE: Have a view for int8 to pass in.
    set_model_index(data)
    {
      if (!(index_array instanceof Int8Array)) {
        console.log("ERROR: Set model index wasnt given int8array");
        return -1;
      }

      index_array[this.byte_index] = data
    }

    // NOTE: Have a view for int8 to pass in.
    set_texture_index(data)
    {
      if (!(index_array instanceof Int8Array)) {
        console.log("ERROR: Set texture index wasnt given int8array");
        return -1;
      }

      index_array[this.byte_index + 1] = data;
    }

     // NOTE: Have a view for float32 to pass in.
    get_position_into(pos)
    {

      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Get position wasnt given float32array");
        return -1;
      }

      const x = transform_array[this.transform_index]
      const y = transform_array[this.transform_index + 1]
      const z = transform_array[this.transform_index + 2]

      pos.set([x, y, z]);

      return 1;
    }

    // NOTE: Have a view for float32 to pass in.
    get_position()
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Get position wasnt given float32array");
        throw new Error("Something went wrong");
        return -1;
      }

      const x = transform_array[this.transform_index]
      const y = transform_array[this.transform_index + 1]
      const z = transform_array[this.transform_index + 2]

      return new Float32Array([x, y, z]);
    }

    // NOTE: Have a view for float32 to pass in.
    set_position(data)
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Set position wasnt given float32array");
        throw new Error("Something went wrong");
        return -1;
      }

      this.set_dirty_bit(1);

      return this.set_vector3(this.transform_index, data)
    }

    // NOTE: Have a view for float32 to pass in.
    get_scale()
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Get scale wasnt given float32array");
        throw new Error("Something went wrong");
        return -1;
      }

      return transform_array[this.transform_index + OFFSET_TRANSFROM_SCALE];
    }

    // NOTE: Have a view for float32 to pass in.
    set_scale(data)
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Set scale wasnt given float32array");
        return -1;
      }

      this.set_dirty_bit(1);

      transform_array[this.transform_index + OFFSET_TRANSFROM_SCALE] = data;
    }

    // NOTE: Have a view for float32 to pass in.
    get_rotation_into(rot)
    {
      assert(arguments.length ==  1, "Wrong parmas get rot")
      assert(transform_array instanceof Float32Array, "ERROR: Get rotation wasnt given float32array")
      assert(assert_no_NaN_array(rot), "nan in rot get rot");
      assert(rot.length === 4, "rot not long engouh get rot")

      const x = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION]
      const y = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION + 1]
      const z = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION + 2]
      const w = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION + 3]

      return rot.set([x, y, z, w]);
    }

    // NOTE: Have a view for float32 to pass in.
    get_rotation()
    {
      assert(arguments.length == 0, "Too many parmas get rot")
      assert(transform_array instanceof Float32Array, "ERROR: Get rotation wasnt given float32array")

      const x = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION]
      const y = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION + 1]
      const z = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION + 2]
      const w = transform_array[this.transform_index + OFFSET_TRANSFROM_ROTATION + 3]

      return new Float32Array([x, y, z, w]);
    }

    // NOTE: Have a view for float32 to pass in.
    set_rotation(data)
    {
      assert(arguments.length ==  1, "Wrong parmas get rot")
      assert(transform_array instanceof Float32Array, "ERROR: Get rotation wasnt given float32array")
      assert(assert_no_NaN_array(data), "nan in rot get rot");
      assert(data.length === 4, "rot not long engouh get rot")

      this.set_dirty_bit(1);

      return this.set_vector4(this.transform_index + OFFSET_TRANSFROM_ROTATION, data)
    }

    get_world_matrix(World_Matrix, tmp_pos, tmp_rot)
    {
      if (index_array[this.dirty_bit] != 1)
      {
        // console.log("saved amtrix")
        this.get_matrix_into(World_Matrix);
        return World_Matrix;
      }
      else
      {   
        // console.log("calc amtrix")
        this.get_position_into(tmp_pos);
        let tmp_scale = this.get_scale();
        this.get_rotation_into(tmp_rot);

        this.set_dirty_bit(0);

       // this.get_matrix_into(World_Matrix);

        // TO DO: Reuse memroy in that func
        let new_matrix = helper.get_world_matrix_array(tmp_pos, tmp_rot, tmp_scale);

        this.set_matrix(this.matrix_index, new_matrix);
        this.get_matrix_into(World_Matrix);

        return new_matrix;
      }
    }

    set_dirty_bit(data)
    {
      return index_array[this.dirty_bit] = data;
    }

    // NOTE: Have a view for float32 to pass in.
    get_mass()
    {
      assert(transform_array instanceof Float32Array, "ERROR: Get mass wasnt given float32array")

      return transform_array[this.mass_index];
    }

    // NOTE: Have a view for float32 to pass in.
    set_mass(data)
    {
      assert(transform_array instanceof Float32Array, "ERROR: Set mass wasnt given float32array")
      assert(isFinite(data), "Data NaN in set mass")
      assert(data instanceof Number, "Data not number in set mass")

      transform_array[this.mass_index] = data;
    }

    // NOTE: Have a view for float32 to pass in.
    get_force_into(force)
    {
      assert(transform_array instanceof Float32Array, "ERROR: Get force wasnt given float32array")

      const x = transform_array[this.force_index]
      const y = transform_array[this.force_index + 1]
      const z = transform_array[this.force_index + 2]

      force.set([x, y, z])

      return force;
    }

    // NOTE: Have a view for float32 to pass in.
    set_force(data)
    {
      assert(transform_array instanceof Float32Array, "ERROR: Set force wasnt given float32array")
      assert_no_NaN_array(data, "Data NaN in set force")
      return this.set_vector3(this.force_index, data)
    }

    // NOTE: Have a view for float32 to pass in.
    add_force(data)
    {
      assert(transform_array instanceof Float32Array, "ERROR: Set force wasnt given float32array")
      assert_no_NaN_array(data, "Data NaN in set force")
      return this.add_vector3(this.force_index, data)
    }

    // NOTE: Have a view for int8 to pass in.
    // TO DO: RENAME
    get_is_active_index()
    {
      assert(index_array instanceof Int8Array, "ERROR: Get model index wasnt given int8array")

      return index_array[this.is_active_index];
    }

    // NOTE: Have a view for int8 to pass in.
    set_is_active_index(active_index)
    {
      assert(index_array instanceof Int8Array, "ERROR: Get model index wasnt given int8array")

      return index_array[this.is_active_index] = active_index;
    }

    get_matrix()
    {
      // TO DO: Magic number
      let Matrix = new Float32Array(16);

      for (let i = 0; i < 4; i++)
      {
        for (let j = 0; j < 4; j++)
        {
          Matrix[(i * 4) + j] = transform_array[this.matrix_index + (i * 4) + j];
        }
      }

      return Matrix
    }

    get_matrix_into(Matrix)
    {
      for (let i = 0; i < 4; i++)
      {
        for (let j = 0; j < 4; j++)
        {
          Matrix[(i * 4) + j] = transform_array[this.matrix_index + (i * 4) + j];
        }
      }
    }

    set_vector3(offset, data)
    {
      assert(arguments.length == 2)
      assert((transform_array instanceof Float32Array), "ERROR: Set vector3 wasnt given float32array");
      assert((data instanceof Float32Array), "ERROR: Set vector3 wasnt given data float32array"); 
      assert(data.length == 3, "data length bad");
      assert(offset >= 0, "offset not valid");
      assert(assert_no_NaN_array(data), "data has nan");


      transform_array[offset] = data[0];
      transform_array[offset + 1] = data[1];
      transform_array[offset + 2] = data[2];

      return BYTES_OF_VECTOR3;
    }

    add_vector3(offset, data)
    {
      assert(arguments.length == 2)
      assert((transform_array instanceof Float32Array), "ERROR: Set vector3 wasnt given float32array");
      assert((data instanceof Float32Array), "ERROR: Set vector3 wasnt given data float32array"); 
      assert(data.length === 3 || data.length === 4, "data length bad");
      assert(offset >= 0, "offset not valid");
      assert(assert_no_NaN_array(data), "data has nan");


      transform_array[offset] = transform_array[offset] + data[0];
      transform_array[offset + 1] = transform_array[offset + 1] + data[1];
      transform_array[offset + 2] = transform_array[offset + 2] + data[2];

      return BYTES_OF_VECTOR3;
    }

    set_vector4(offset, data)
    {
      assert(arguments.length == 2)
      assert((transform_array instanceof Float32Array), "ERROR: Set vector4 wasnt given float32array");
      assert((data instanceof Float32Array), "ERROR: Set vector4 wasnt given data float32array"); 
      assert(data.length == 4, "data length bad");
      assert(offset >= 0, "offset not valid");
      assert(assert_no_NaN_array(data), "data has nan");

      transform_array[offset] = data[0];
      transform_array[offset + 1] = data[1];
      transform_array[offset + 2] = data[2];
      transform_array[offset + 3] = data[3];

      return BYTES_OF_VECTOR4;
    }


    set_matrix(offset, data)
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Set vector3 wasnt given float32array");
        return -1;
      }

      if (!(data instanceof Float32Array)) {
        console.log("ERROR: Set vector3 wasnt given data float32array");
        return -1;
      }

      for (let i = 0; i < 4; i++)
      {
        for (let j = 0; j < 4; j++)
        {
          transform_array[offset + (i * 4) + j] = data[(i * 4) + j];
        }
      }

      return BYTES_OF_MATRIX;
    }

    set_float32( offset, data)
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Set Float32 wasnt given float32array");
        return -1;
      }

      transform_array[offset] = data;

      return BYTES_OF_FLOAT_32;
    }

    set_int8(offset, data)
    {
      if (!(index_array instanceof Int8Array)) {
        console.log("ERROR: Set setInt8 wasnt given Int8Array");
        return -1;
      }

      index_array[offset] = data;

      return BYTES_OF_FLOAT_32;
    }

    set_BRDF_params( offset, data)
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Set BRDF Params wasnt given float32array");
        return -1;
      }

      if (!(data instanceof Float32Array)) {
        console.log("ERROR: Set  BRDF Params  wasnt given data float32array");
        return -1;
      }

      let index = 0;

      // Set BRDF Params
      let base_index = 0;

     // ROUGHNESS
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // ROUGHNESS_SQUARED
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // SUBSURFACE
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // ANISOTROPIC
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // CLEARCOAT
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // CLEARCOAT_GLOSS
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // SPECULAR
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // SPECULAR_TINT
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // METALLIC
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // SHEEN
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;
      // SHEEN_TINT
      index += set_float32( offset + base_index, param_array[base_index]);
      ++base_index;

      return index;
    }

    // NOTE: Have a view for int8 to pass in.
    get_BRDF_index()
    {
      if (!(index_array instanceof Int8Array)) {
        console.log("ERROR: Get BRDF index wasnt given int8array");
        return -1;
      }

      return index_array[this.BRDF_index];
    }

     // NOTE: Have a view for float32 to pass in.
    get_velocity_into(pos)
    {

      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Get position wasnt given float32array");
        return -1;
      }

      const x = transform_array[this.velocity_field_index]
      const y = transform_array[this.velocity_field_index + 1]
      const z = transform_array[this.velocity_field_index + 2]

      pos.set([x, y, z]);

      return 1;
    }

    // NOTE: Have a view for float32 to pass in.
    get_velocity()
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Get position wasnt given float32array");
        throw new Error("Something went wrong");
        return -1;
      }

      const x = transform_array[this.velocity_field_index]
      const y = transform_array[this.velocity_field_index + 1]
      const z = transform_array[this.velocity_field_index + 2]

      return new Float32Array([x, y, z]);
    }

    // NOTE: Have a view for float32 to pass in.
    set_velocity(data)
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Set position wasnt given float32array");
        throw new Error("Something went wrong");
        return -1;
      }

      return this.set_vector3(this.velocity_field_index, data)
    }

    get_parent_matrix()
    {
      // TO DO: Magic number
      let Matrix = new Float32Array(16);

      for (let i = 0; i < 4; i++)
      {
        for (let j = 0; j < 4; j++)
        {
          Matrix[(i * 4) + j] = transform_array[this.parent_matrix_index + (i * 4) + j];
        }
      }

      return Matrix
    }

    get_parent_matrix_into(Matrix)
    {
      for (let i = 0; i < 4; i++)
      {
        for (let j = 0; j < 4; j++)
        {
          Matrix[(i * 4) + j] = transform_array[this.parent_matrix_index + (i * 4) + j];
        }
      }
    }
    
    set_parent_matrix(data)
    {
      if (!(transform_array instanceof Float32Array)) {
        console.log("ERROR: Set vector3 wasnt given float32array");
        return -1;
      }

      if (!(data instanceof Float32Array)) {
        console.log("ERROR: Set vector3 wasnt given data float32array");
        return -1;
      }

      for (let i = 0; i < 4; i++)
      {
        for (let j = 0; j < 4; j++)
        {
          transform_array[this.parent_matrix_index + (i * 4) + j] = data[(i * 4) + j];
        }
      }

      return BYTES_OF_MATRIX;
    }

    integrator(force)
    {
        assert(arguments.length === 1);
        assert_no_NaN_array(force);

        let current_position = this.get_position();
        assert_no_NaN_array(current_position);

        let current_rotation = this.get_rotation();
        assert_no_NaN_array(current_rotation);
        
        let current_velocity = this.get_velocity();
        assert_no_NaN_array(current_velocity);

        console.log("Current vel: " + current_velocity);

        // Accel is a constant set
        // A = FORCE / MASS
        const accel = helper.vector_3_add(helper.vector_div_scalar_into(force, this.get_mass()), GRAVITY_PHYSICS_OBJECTS);

        // V += A * dt
        let new_velocity = helper.vector_3_add_into(current_velocity, helper.vector_mult_scalar_into(accel, time_step.DT));
        assert_no_NaN_array(new_velocity);

        // Add damping
        new_velocity = helper.vector_mult_scalar_into(new_velocity, BASIC_DAMPING)

        this.set_velocity(new_velocity);

        // P += V * dt
        let new_position = helper.vector_3_add_into(current_position, helper.vector_mult_scalar_into(new_velocity, time_step.DT));
        assert_no_NaN_array(new_position);

        this.set_position(new_position);

        let new_rotation = helper.rotate_normalized_lerp(current_rotation, helper.vector_norm_into(new_velocity), TEST_MAX_ACCEL);
        console.log("new roation: " + new_rotation);
        assert_no_NaN_array(new_rotation);
        
        this.set_rotation(new_rotation);

        // dt just use time since last render do somethign better at end

        // TO DO: fix time step
        // TO DO: Debug ray of enemy going forward. also maybe add more debug rays
    }
}

const DEFAULT_ARROW_OBJECT_INFO = Object.freeze({
  VERTEX_INDEX: 0,
  TEXTURE_INDEX: 0,
  SCALE: 1,
  PARAM_ARRAY_INDEX: BRDF_configs.BASIC_INDEX,
  MASS: 0.3,
  ARROW_OFFSET_FROM_FRONT: -7,
  SHOOT_FORCE: -4000,
})

let arrow_to_shoot = 0;

export function shoot_object(camera_pos, look_vector, held_time)
{
  assert(arguments.length === 3, "Argument length wrong shoot obj");
  assert(!isNaN(held_time), "arrow angle is null");
  assert_no_NaN_array(camera_pos, "Camera value in shoot object has NaN");
  assert_no_NaN_array(look_vector, "Look vector in shoot object has Nan")
  look_vector = helper.vector_norm_into(look_vector);

  const arrow_pos = helper.vector_3_add(camera_pos, helper.vector_mult_scalar(look_vector, DEFAULT_ARROW_OBJECT_INFO.ARROW_OFFSET_FROM_FRONT), true)
  const arrow_rot = helper.dir_vector_to_quaternion(look_vector, helper.WORLD_UP_VECTOR);
  
  assert_no_NaN_array(arrow_pos, "shoot obj pos has nan");
  assert_no_NaN_array(arrow_rot, "shoot obj rot has nan");

  // Will garbage collector handle this 
  // TO DO: DONT MAKE NEW OBJECT EVERY TIME JSUT RE USE.
  physics_objects[arrow_to_shoot] = new physics_object(arrow_to_shoot, DEFAULT_ARROW_OBJECT_INFO.VERTEX_INDEX, DEFAULT_ARROW_OBJECT_INFO.TEXTURE_INDEX, arrow_pos, DEFAULT_ARROW_OBJECT_INFO.SCALE, arrow_rot, helper.ZEROS_MATRIX, DEFAULT_ARROW_OBJECT_INFO.PARAM_ARRAY_INDEX, DEFAULT_ARROW_OBJECT_INFO.MASS);  

  // TO DO: INVESTIGATE MAKING NEGATIVE
  const shoot_force = -get_accel_of_arrow(held_time, physics_objects[arrow_to_shoot]);
  assert(!isNaN(shoot_force), "shoot force NaN")
  console.log("Shoot force: " + shoot_force);
  console.log("accel addedL: " + helper.vector_mult_scalar(look_vector, shoot_force))

  physics_objects[arrow_to_shoot].add_force(helper.vector_mult_scalar(look_vector, shoot_force));

  arrow_to_shoot = (arrow_to_shoot + 1) & (AMOUNT_OF_PHYSICS_OBJECTS - 1);
}

export function physics_objects_inegrators()
{
  let tmp_force = new Float32Array(3);
  let tmp_pos = new Float32Array(3);
  const min_max = {min: new Float32Array(3), max: new Float32Array(3)};

  for (let i = 0; i < physics_objects.length; i++)
  {
    const physics_object = physics_objects[i];
  
    if (physics_object != null && (physics_object.get_is_active_index() == -1))
    {
      physics_object.integrator(physics_object.get_force_into(tmp_force));
      physics_object.set_force(helper.ZEROS);
      check_physics_object_collision(physics_object, min_max, tmp_pos, tmp_force);
    }
  }
}

const COLLISION_LENGTH_FOR_ARROW = 0.3;

export function check_physics_object_collision(physics_object, min_max, tmp_pos, tmp_arrow_dir)
{
  physics_object.get_velocity_into(tmp_arrow_dir);
  helper.vector_norm_into(tmp_arrow_dir);

  physics_object.get_position_into(tmp_pos);

  let arrow_ray = new ray(tmp_pos[0],tmp_pos[1],tmp_pos[2],tmp_arrow_dir[0],tmp_arrow_dir[1],tmp_arrow_dir[2]);

  for (let i = 0; i < render.AMOUNT_OF_OBJECTS; i++)
  {
    const game_object = render.game_object_array[i];
    game_object.get_min_into_struct(min_max);
    game_object.get_max_into_struct(min_max);

    // console.log("Max: " + min_max.max);
    // console.log("Min: " + min_max.min);

    if (constrained_ray_AABB_intersection(arrow_ray, COLLISION_LENGTH_FOR_ARROW, min_max.min, min_max.max))
    {
      physics_object.set_is_active_index(i);

      const parent_matrix = game_object.get_matrix();
      physics_object.set_parent_matrix(parent_matrix);
      const nu_local = helper.get_new_local_matrix(parent_matrix, physics_object.get_matrix());
      // Set new local matrix  
      physics_object.set_matrix(physics_object.matrix_index, nu_local);

    }
  }
} 

export function assert_same_world(before, after, epsilon = 1e-4)
{
  let max_diff = 0;

  for (let i = 0; i < 16; i++)
  {
    const diff = Math.abs(before[i] - after[i]);
    // NaN must fail too
    if (Number.isNaN(diff)) max_diff = Infinity;
    else max_diff = Math.max(max_diff, diff);
  }

  const passed = max_diff <= epsilon;

  console.log(passed ? "PASS" : "FAIL", "max diff:", max_diff);
  if (!passed)
  {
    console.log("before:", Array.from(before));
    console.log("after: ", Array.from(after));
  }

  return passed;
}

export function create_physics_matrixs(device, sizet)
{
  PHYSICS_MATS = device.createBuffer({
    size: sizet * AMOUNT_OF_PHYSICS_OBJECTS, 
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });

  return PHYSICS_MATS;
}

export function create_physics_bind_groups(device, renderPipeline, sizet, BRDF_PARAMS)
{
  for (let i = 0; i < AMOUNT_OF_PHYSICS_OBJECTS; i++)
  {
    PHYSICS_BIND_GROUPS[i] = device.createBindGroup({
    layout: renderPipeline.getBindGroupLayout(0),
    entries: [
        {binding: 0, resource: {
          buffer: PHYSICS_MATS,
          offset: sizet * i
        }},
        {binding: 1, resource: {
          buffer: BRDF_PARAMS,
          offset: object_info.SIZE_OF_BRDF_PARAMS_BYTES * i
        }},
    ],
    });
  }
}

export const A_0 = 500;

export const A_PRIME = 5000;

export const A_DECAY = 2500;

export const PULL_TIME_START = 0;
 
export const PULL_TIME_PEAK = 1.4;

export const PULL_TIME_START_DECAY = 1.7;

export const PULL_TIME_END_DECAY = 2.0; 

// TO DO: REMOVE EXPORT AFTER TEST
export function get_accel_of_arrow(held_time, physics_obj)
{
  assert(arguments.length === 2, "get accel bad args");
  assert(!isNaN(held_time), "draw angle nan");
  assert(physics_obj instanceof physics_object, "physics obj not physics object");

  const held_time_interpolator = helper.inv_lerp_clamped(PULL_TIME_START, PULL_TIME_PEAK, held_time);

  const decay_time_interpolator = helper.inv_lerp_clamped(PULL_TIME_START_DECAY, PULL_TIME_END_DECAY, held_time);

  const decay_amount = helper.lerp_clamped(0, A_DECAY, decay_time_interpolator);

  const force = helper.lerp_clamped(A_0, A_PRIME, held_time_interpolator) - decay_amount;
  
  console.log("FORCEl:" +  force);

  return force;
}
