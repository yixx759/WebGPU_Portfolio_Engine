import * as render from './Render.js';
import * as helper from './Helper_Funcs.js';
import * as save_funcs from './Save_Funcs.js'
import { makeColliderFromVerts, AABB, ray, ray_AABB_intersection} from './Collider_Funcs.js'
import * as debug_utils from './Debug_Utils.js'
import * as physics_object from './Physics_Object.js'

const canvas = document.querySelector('#gpuCanvas');

export const targetPos = [0,0,2];
export const up = [0,1,0];

const DEBUG_TARGET_SENSITIVITY = 1;

export var debug_target_keyX = 0;
export var debug_target_keyXDown = 0;
export var debug_target_keyY = 0;
export var debug_target_keyYDown = 0;
export var debug_target_keyZ = 0;
export var debug_target_keyZDown = 0;

export var keyX = 0;
export var keyXDown = 0;
export var keyY = 0;
export var keyYDown = 0;
export var keyZ = 0;
export var keyZDown = 0;

const DEBUG_CAM_SPEED  = 2;

const MOUSE_SPEED_X = 0.005;
const MOUSE_SPEED_Y = 0.005;

const Y_ANGLE_CAM_CLAMP = 50 * Math.PI / 180;

export var mouse_X = 0;
export var mouse_Y = 0;

document.addEventListener('keydown', async function(evt) {

  if (render.SAVE_CURRENT_STATE)
  {
      if (evt.ctrlKey && evt.key.toLowerCase() == 'm')
      {
        console.log("Save!");
        if (!render.DEBUG_MODE)
        {
          await save_funcs.save_file(render.AMOUNT_OF_OBJECTS, render.game_object_array, cam_pos, render.coeffs);
        }
        else if (!debug_utils.is_object_selected)
        {
          console.log(render.tmp_debug_pos);
          await save_funcs.save_file(render.AMOUNT_OF_OBJECTS, render.game_object_array, render.tmp_debug_pos, render.coeffs);
        }
      }
  }
})

const MOVE_SPEED = 5;

document.addEventListener('keydown', function(evt) {

  // if (render.SAVE_CURRENT_STATE)
  // {
  //     if (evt.ctrlKey && evt.key.toLowerCase() == 'm')
  //     {
  //       console.log("Save!");
  //       await save_funcs.save_file(render.AMOUNT_OF_OBJECTS, render.game_object_array, cam_pos, render.coeffs);
  //     }
  // }

  if (!debug_utils.is_object_selected)
  {

    if (evt.key.toLowerCase() === 'w') {
      render.debugLog("Up");
      keyZDown = -0.1 * MOVE_SPEED;
    } else if (evt.key.toLowerCase() === 's') {
      render.debugLog("Down");
      keyZDown = 0.1 * MOVE_SPEED;
    }

    if (evt.key.toLowerCase() === 'd') {
      render.debugLog("Right");
      keyXDown = -0.1 * MOVE_SPEED;
    } else if (evt.key.toLowerCase() === 'a') {
      render.debugLog("Left");
      keyXDown = 0.1 * MOVE_SPEED;
    }

    if (evt.key.toLowerCase() === 'e') {
      render.debugLog("forward");
      keyYDown = 0.1 * MOVE_SPEED;
    } else if (evt.key.toLowerCase() === 'q') {
      render.debugLog("down");
      keyYDown = -0.1 * MOVE_SPEED;
    }

    // DEBUG Control

    if (render.MOVE_TARGET_TEST)
    {
      if (evt.key.toLowerCase() === 'ArrowUp') {
      render.debugLog("Debug Up");
      debug_target_keyZDown = -0.1;
    } else if (evt.key.toLowerCase() === 'ArrowDown') {
      render.debugLog("Debug Down");
      debug_target_keyZDown = 0.1;
    }

    if (evt.key.toLowerCase() === 'ArrowRight') {
      render.debugLog("Debug Right");
      debug_target_keyXDown = 0.1;
    } else if (evt.key.toLowerCase() === 'ArrowLeft') {
      render.debugLog("Debug Left");
      debug_target_keyXDown = -0.1;
    }

    if (evt.key.toLowerCase() === 'f') {
      render.debugLog("Debug forward");
      debug_target_keyYDown = 0.1;
    } else if (evt.key.toLowerCase() === 'h') {
      render.debugLog("Debug down");
      debug_target_keyYDown = -0.1;
    }
    }
  }

}, false);

document.addEventListener('keyup', function(evt) {
  
    if (evt.key.toLowerCase() === 'w' || evt.key.toLowerCase() === 's') {
        render.debugLog("debug Z stop");
        keyZDown = 0;
      }

    if (evt.key.toLowerCase() === 'd' || evt.key.toLowerCase() === 'a') {
      render.debugLog("debug X stop");
      keyXDown = 0;
    }

    if (evt.key.toLowerCase() === 'e' || evt.key.toLowerCase() === 'q') {
      render.debugLog("debug Y stop");
      keyYDown = 0;
    }
    
  // DEBUG Control

  if (render.MOVE_TARGET_TEST)
      {
    if (evt.key.toLowerCase() === 'ArrowUp' || evt.key.toLowerCase() === 'ArrowDown') {
      render.debugLog("Z stop");
      debug_target_keyZDown = 0;
    }

    if (evt.key.toLowerCase() === 'ArrowRight' || evt.key.toLowerCase() === 'ArrowLeft') {
      render.debugLog("X stop");
      debug_target_keyXDown = 0;
    }

    if (evt.key.toLowerCase() === 'f' || evt.key.toLowerCase() === 'h') {
      render.debugLog("Y stop");
      debug_target_keyYDown = 0;
    }
      }

}, false);

document.addEventListener('mousemove', function(evt) {
    mouse_X = mouse_X + evt.movementX * MOUSE_SPEED_X;
    mouse_Y = Math.max(Math.min(mouse_Y + evt.movementY * MOUSE_SPEED_Y, Y_ANGLE_CAM_CLAMP), -Y_ANGLE_CAM_CLAMP);
})

let mouse_down_time = 0;
canvas.addEventListener('mousedown', function(evt) {
    mouse_down_time = performance.now();
})

canvas.addEventListener('mouseup', function(evt) {
    const held_time = (performance.now() - mouse_down_time) / 1000; // secs

    if (!render.DEBUG_MODE)
    {
        physics_object.shoot_object(cam_pos, global_look_vector, held_time);
    } 
})

canvas.addEventListener("click", async () => {
   if (document.pointerLockElement != canvas) {
      await canvas.requestPointerLock();
   }
});

// Put up here to avoid re allocation
export var cam_pos = new Float32Array([0,0,10, 1]);
export var cam_pos_prev = new Float32Array([0,0,0, 1]);
export var forward_vector_mat = new Float32Array([Math.cos(mouse_X), -Math.sin(mouse_X), Math.sin(mouse_X), Math.cos(mouse_X)]);
export var debug_forward_vector_mat = new Float32Array([Math.cos(mouse_X), -Math.sin(mouse_X), Math.sin(mouse_X), Math.cos(mouse_X)]);
export var global_look_vector;

export function move_and_look(game_object_array, tmp_pos, tmp_half, player_collider, OBJECTS_TO_RENDER, MOVE_TARGET_TEST, SINGLE_TEST, debug = false)
{
// debugLog("mouse x: " + mouse_X);
  // debugLog("mouse y: " + mouse_Y);

  if (MOVE_TARGET_TEST)
  {
    debug_target_keyX += debug_target_keyXDown * DEBUG_TARGET_SENSITIVITY;
    debug_target_keyY += debug_target_keyYDown * DEBUG_TARGET_SENSITIVITY;
    debug_target_keyZ += debug_target_keyZDown * DEBUG_TARGET_SENSITIVITY;
  }

  forward_vector_mat.set([Math.cos(mouse_X), -Math.sin(mouse_X), Math.sin(mouse_X), Math.cos(mouse_X)]);

  if (SINGLE_TEST)
  {
    helper.vector_add_cam(cam_pos, keyXDown, keyZDown);
  }
  else if (debug)
  {

    helper.vector_debug_add_cam(cam_pos, keyZDown * Math.cos(mouse_X) * Math.cos(mouse_Y) * DEBUG_CAM_SPEED,  keyZDown * Math.sin(mouse_Y) * DEBUG_CAM_SPEED, keyZDown * Math.sin(mouse_X) * Math.cos(mouse_Y) * DEBUG_CAM_SPEED);
    helper.vector_debug_add_cam(cam_pos, keyXDown * Math.sin(mouse_X) * Math.cos(mouse_Y) * DEBUG_CAM_SPEED, keyZDown * Math.sin(mouse_Y) * DEBUG_CAM_SPEED, -keyZDown * Math.cos(mouse_X) * Math.cos(mouse_Y) * DEBUG_CAM_SPEED);
  }
  else
  {
    helper.vector_add_cam(cam_pos, keyZDown * forward_vector_mat[0] + keyXDown * forward_vector_mat[1], keyZDown * forward_vector_mat[2] + keyXDown * forward_vector_mat[3]);
  }
 
  if (!debug)
  {
    for (let i = 0; i < OBJECTS_TO_RENDER; i++)
    {
      game_object_array[i].get_position_into(tmp_pos);
      game_object_array[i].get_half_into(tmp_half);
  
      if (AABB(tmp_pos, tmp_half, cam_pos, player_collider) && !SINGLE_TEST)
      {
        helper.vector_assign_cam(cam_pos, cam_pos_prev);
      }
    }
  }
   
  helper.vector_assign_cam(cam_pos_prev, cam_pos);

  //TO Do : make new target pos forward vec and use new const.
  // First xz vector = cos(mouseX) , 0  ,sin(mouseX)
  // First (xz)y vector = cos(mouseX) * cos(mouseY), sin(mouseY)  ,sin(mouseX) * cos(mouseY)
  let look_vector = new Float32Array([forward_vector_mat[0] * Math.cos(mouse_Y), Math.sin(mouse_Y), forward_vector_mat[2] * Math.cos(mouse_Y)]);
  global_look_vector = look_vector

  return look_vector;
}
