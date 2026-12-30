const PI: f32 = 3.141592653589793;
const ONE_OVER_PI: f32 = 0.31830988618;

const TOTAL_COEFF = 16;
const COLOR_CHANNELS = 3;

const SH_COEFF_R_OFFSET = 0;
const SH_COEFF_G_OFFSET = TOTAL_COEFF;
const SH_COEFF_B_OFFSET = TOTAL_COEFF * 2;

const C: array<f32, 10> = array<f32, 10>(
  sqrt(ONE_OVER_PI) * 0.5,
  sqrt(3 * ONE_OVER_PI) * 0.5,
  sqrt(15 * ONE_OVER_PI) * 0.5,
  sqrt(5 * ONE_OVER_PI) * 0.25,
  sqrt(15 * ONE_OVER_PI) * 0.25,
  sqrt(70 * ONE_OVER_PI) * 0.125,
  sqrt(105 * ONE_OVER_PI) * 0.5,
  sqrt(42 * ONE_OVER_PI) * 0.125,
  sqrt(7 * ONE_OVER_PI) * 0.25,
  sqrt(105 * ONE_OVER_PI) * 0.25);

fn y00(x : f32, y : f32, z : f32) -> f32 { return C[0]; }
fn y_11(x : f32, y : f32, z : f32) -> f32 { return C[1] * y; }
fn y01(x : f32, y : f32, z : f32) -> f32 { return C[1] * z; }
fn y11(x : f32, y : f32, z : f32) -> f32 { return C[1] * x; }
fn y_22(x : f32, y : f32, z : f32) -> f32 { return C[2] * y * x; }
fn y_12(x : f32, y : f32, z : f32) -> f32 { return C[2] * y * z; }
fn y02(x : f32, y : f32, z : f32) -> f32 { return C[3] * (3 * z * z - 1.0); }
fn y12(x : f32, y : f32, z : f32) -> f32 { return C[2] * x * z; }
fn y22(x : f32, y : f32, z : f32) -> f32 { return C[4] * (x*x - y*y); }
fn y_33(x : f32, y : f32, z : f32) -> f32 { return C[5] * y * (3*x*x - y*y); }
fn y_23(x : f32, y : f32, z : f32) -> f32 { return C[6] * z * (y*x); }
fn y_13(x : f32, y : f32, z : f32) -> f32 { return C[7] * y * (5*z*z -1); }
fn y03(x : f32, y : f32, z : f32) -> f32 { return C[8] * z * (5*z*z - 3); }
fn y13(x : f32, y : f32, z : f32) -> f32 { return C[7] * x * (5 * z * z - 1); }
fn y23(x : f32, y : f32, z : f32) -> f32 { return C[9] * z * (x*x - y*y); }
fn y33(x : f32, y : f32, z : f32) -> f32 { return C[5] * x * (x*x - 3*y*y); }

// TO 
fn eval_SH_basis(d : vec3f) -> array<f32, TOTAL_COEFF> { 
  let x = d[0];
  let y = d[1];
  let z = d[2];

  let res = array<f32, TOTAL_COEFF>(
    y00(x,y,z), // l = 0
    y_11(x,y,z), // l = 1
    y01(x,y,z),
    y11(x,y,z),
    y_22(x,y,z), // l = 2
    y_12(x,y,z),
    y02(x,y,z),
    y12(x,y,z),
    y22(x,y,z),
    y_33(x,y,z), // l = 3
    y_23(x,y,z),
    y_13(x,y,z),
    y03(x,y,z),
    y13(x,y,z),
    y23(x,y,z),
    y33(x,y,z)
  ); 

 return res;
}

fn eval_SH_rep(coeffs : array<f32, TOTAL_COEFF * COLOR_CHANNELS>, d : vec3f, offset : i32) -> f32
{
  var basis = eval_SH_basis(d);

  for (var i = 0; i < TOTAL_COEFF; i++)
  {
    basis[i] = basis[i] * coeffs[i + offset];
  }

  var total : f32 = 0;

  for (var i = 0; i < TOTAL_COEFF; i++)
  {
    total  = total + basis[i];
  }

  return total;
}

// TO DO: SPLit world from rest of these as they are shared vals.
struct MATS {
  World : mat4x4f,
  View : mat4x4f,
  Pers : mat4x4f,
  cam_pos : vec4f,
}

// TO DO: THis wont change ever make sure javas acocunts for this
struct PARAM {
  ROUGHNESS: f32,
  ROUGHNESS_SQUARED: f32, // ROUGHNESS * ROUGHNESS
  SUBSURFACE: f32 ,
  ANISOTROPIC: f32 ,
  CLEARCOAT: f32 , // 0 - 0.25
  CLEARCOAT_GLOSS: f32 ,
  SPECULAR: f32, // 0 - 0.08 dont change coeffucent mult 0 - 1 by 0.08f
  SPECULAR_TINT: f32 ,
  METALLIC: f32 ,
  SHEEN: f32 ,
  SHEEN_TINT: f32 ,
}

struct VertexOut {
  @builtin(position) position : vec4f,
  @location(0) norm: vec3f,
  @location(1) wpos: vec3f
}

@group(0) @binding(0) var<uniform> mats: MATS;
@group(0) @binding(1) var<uniform> params: PARAM;

fn inverse3x3(m: mat3x3<f32>) -> mat3x3<f32> {
    let a = m[0][0]; let b = m[1][0]; let c = m[2][0];
    let d = m[0][1]; let e = m[1][1]; let f = m[2][1];
    let g = m[0][2]; let h = m[1][2]; let i = m[2][2];

    let det = a*(e*i - f*h) - b*(d*i - f*g) + c*(d*h - e*g);

    let invDet = 1.0 / det;

    return mat3x3<f32>(
        vec3<f32>(  (e*i - f*h)*invDet, -(b*i - c*h)*invDet,  (b*f - c*e)*invDet ),
        vec3<f32>( -(d*i - f*g)*invDet,  (a*i - c*g)*invDet, -(a*f - c*d)*invDet ),
        vec3<f32>(  (d*h - e*g)*invDet, -(a*h - b*g)*invDet,  (a*e - b*d)*invDet )
    );
}

fn GTR_2_ANISO(alpha_x: f32, alpha_y: f32, h_x: f32, h_y: f32, h_n:f32 ) -> f32
{
  let safe_x = max(0.0001f, alpha_x);
  let safe_y = max(0.0001f, alpha_y);

  return ONE_OVER_PI * (1 / (safe_x * safe_y)) * (1 / pow(((h_x * h_x) / (safe_x * safe_x) + (h_y * h_y) / (safe_y * safe_y) + (h_n * h_n)), 2.0));
}

fn GTR_1_ISO(alpha: f32, h_n:f32 ) -> f32
{
  let square_alpha = clamp(alpha * alpha, 0.0001f, 0.9999f);

  return (square_alpha - 1.0f) / (PI * log(square_alpha) * (1 + (square_alpha - 1) * h_n * h_n));
}

fn G_GGX(alpha : f32, angle: f32) -> f32
{
  let alpha_scaled = alpha + 1;
  let k = (alpha_scaled * alpha_scaled) / 8.0f;
  return angle / (angle * (1.0f - k) + k);
}

struct Instance 
{
  frame_a_offset: i32,
  frame_b_offset: i32,
  t: f32
}

struct Vert {pos: vec3f, normal: vec3f}

@group(0) @binding(2) var<storage, read> instances: array<Instance>;
@group(0) @binding(3) var<storage, read> frames: array<Vert>;

@vertex
fn vertex_main(
               @builtin(vertex_index) vIdx : u32,
               @builtin(instance_index) iIdx : u32,) -> VertexOut
{
  var output : VertexOut;

  let instance = instances[iIdx];

  // // // TO DO: INPUT SHOULD BOTH BE u32

  let frame_a = frames[u32(instance.frame_a_offset) + vIdx];
  let frame_b = frames[u32(instance.frame_b_offset) + vIdx];

  let position = mix(frame_a.pos, frame_b.pos, instance.t);

  //let position = mix(frame_a.pos, frame_b.pos, instance.t);

  // // output.wpos = vec3f(position);
  // output.norm = vec3f(0.0, 0.0, 1.0);
  // // let normal = mix(frame_a.normal, frame_b.normal, instance.t);

  // output.wpos = ((mats.World) * vec4f(position,1)).xyz;
  // output.position = vec4f(position,1);
  // output.position = (mats.Pers * mats.View) * vec4f(output.wpos,1);

  // var worldToNormal : mat3x3<f32> = mat3x3<f32>(
  //     mats.World[0].xyz,  // first column's top 2 elements
  //     mats.World[1].xyz,   // second column's top 2 elements
  //     mats.World[2].xyz   // second column's top 2 elements
  // );

  // worldToNormal = (inverse3x3(worldToNormal));

  // output.norm = worldToNormal * normal;


  // Let position = frame_a.pos;

  let tmpWorld = mat4x4f(
    vec4f( 25.0, 0.0, 0.0, 0.0),  // column 0
    vec4f( 0.0, 25.0, 0.0, 0.0),  // column 1
    vec4f( 0.0, 0.0, 25.0, 0.0),  // column 2
    vec4f(20.0, 0.0, 0.0, 1.0),  // column 3: translation
);

  output.wpos = ((tmpWorld) * vec4f(position,1)).xyz;
  // output.position = vec4f(position,1);
  output.position = (mats.Pers * mats.View) * vec4f(output.wpos,1);
    
  output.norm = vec3f(0.0, 0.0, 1.0);

  return output;
}

@group(1) @binding(0) var ourSampler: sampler;
@group(1) @binding(1) var ourTexture: texture_2d<f32>;

// TO DO: Try to get f16 back

// Light Stuff
struct DIR_LIGHT {
  dir : vec3f,
  intensity : f32
}

struct POINT_LIGHT {
  pos : vec3f,
  intensity : f32,
  attenuation : f32
}

const INCLUDE_POINT_LIGHTS = true;

const TOTAL_POINT_LIGHT_NUMBER = 3;
const INVERSE_DENOM_CONST = 0.001;

// TO DO: Maybe Switch to linear fall off after r_max * 0.8
const R_MAX = 300;

@group(2) @binding(0) var<uniform> dir_light_info: DIR_LIGHT;
@group(2) @binding(1) var<uniform> point_light_info: array<POINT_LIGHT, TOTAL_POINT_LIGHT_NUMBER>;

@group(2) @binding(2) var<uniform> sh_coeff: array<f32, TOTAL_COEFF * COLOR_CHANNELS>;

fn SchlickFresnel(x : f32) -> f32 {
    var xtmp = saturate(1.0f - x);
    var x2 = xtmp * xtmp;
    // acerola
    return x2 * x2 * xtmp; // While this is equivalent to pow(1 - x, 5) it is two less mult instructions
}

fn get_tangent(position: vec4f, texcoord: vec2f, normal: vec3f) -> vec3f 
{
  let der_x = dpdx(position);
  let der_y = dpdy(position);

  let der_uv_x = dpdx(texcoord);
  let der_uv_y = dpdy(texcoord);

  let f = 1.0f / (der_uv_x.x * der_uv_y.y - der_uv_y.x * der_uv_x.y);
  var T_4 = normalize(f * (der_uv_y.y * der_x - der_uv_x.y * der_y));
  var T = vec3f(T_4.x, T_4.y, T_4.z);

  let norm = normalize(normal);

  T = normalize(T - dot(T, norm) * norm);

  return T;
}

struct Light_Info {
 base_col: vec4f, 
 ndotv: f32, 
 view: vec3f, 
 norm: vec3f, 
 T: vec3f,
 bitangent: vec3f,
}

fn burley_brdf_dir(light_info :Light_Info, light_dir: vec3f) -> vec4f
{
  let ndotv = max(0.0001f, light_info.ndotv);

  let h = normalize(light_dir + light_info.view);

  let h_n = dot(h, light_info.norm);
  let h_x = dot(h, light_info.T);
  let h_y = dot(h, light_info.bitangent);

  let thetad = max(0,dot(h, light_dir));
  let thetaL = max(0.0001f, dot(normalize(light_info.norm), light_dir));

  let FV = SchlickFresnel(ndotv);
  let FL = SchlickFresnel(thetaL);

  let F90 = (params.ROUGHNESS * thetad * thetad);
  let FD90 = 0.5f + 2 * F90;

  let specular_col = mix(params.SPECULAR * mix(vec4f(1.0f), light_info.base_col, params.SPECULAR_TINT), light_info.base_col, params.METALLIC);

  let fd = mix(1.0, FD90, FL) * mix(1.0, FD90, FV);

  let fss_mid = mix(1.0, F90, FL) * mix(1.0, F90, FV);
  let fss = ((1 / (thetaL * ndotv) - 0.5f) * fss_mid + 0.5);

  let aspect = max(0.0001f, sqrt(1 - 0.9f * params.ANISOTROPIC));
  let aniso_x = params.ROUGHNESS_SQUARED / aspect;
  let aniso_y = params.ROUGHNESS_SQUARED * aspect;
 
  let main_spec = GTR_2_ANISO(aniso_x, aniso_y, h_x, h_y, h_n);
 
  let clear_coat_spec = GTR_1_ISO(params.ROUGHNESS_SQUARED, h_n);

  let D_Specular = main_spec;
  let d_clear = GTR_1_ISO(mix(0.1f, 0.001f, params.CLEARCOAT_GLOSS), h_n);

  let SCHLICK_THETAD = SchlickFresnel(thetad);

  let schlick = mix(specular_col, vec4f(1.0f), SCHLICK_THETAD);
  let schlickClear = mix(0.04, 1.0f, SCHLICK_THETAD);

  let g_spec = G_GGX(params.ROUGHNESS, ndotv) * G_GGX(params.ROUGHNESS, thetaL);
  let g_clear = G_GGX(0.25f, ndotv) * G_GGX(0.25f, thetaL);

  let sheen_colour = mix(vec4f(1.0f), light_info.base_col, params.SHEEN_TINT);
  let sheen = SCHLICK_THETAD * params.SHEEN * sheen_colour;

  let div_4_thetaL_ndotv = (4 * (thetaL) * (ndotv));
  let overall_spec = ((D_Specular * schlick * g_spec) / div_4_thetaL_ndotv) ;
  let overall_clear = ((schlickClear * g_clear * d_clear) * params.CLEARCOAT) / div_4_thetaL_ndotv;

  return vec4f(saturate((((mix(fd, fss, params.SUBSURFACE) * light_info.base_col + sheen).xyz * (1 - params.METALLIC)) + vec3f(overall_clear) + overall_spec.xyz) * thetaL), 1);
}

@fragment
fn fragment_main(fragData: VertexOut) -> @location(0) vec4f
{
    return vec4f(
        abs(fragData.wpos.x),
        abs(fragData.wpos.y),
        abs(fragData.wpos.z),
        1.0
    );
  return vec4f(fragData.wpos.x,fragData.wpos.y, fragData.wpos.z, 1);
  return vec4f(1, 0, 0.3 ,1);

//   let norm = normalize(fragData.norm);

//   let T = get_tangent(fragData.position, fragData.texcoord, (norm));
//   let bitangent = cross(norm, T);

//   let view = normalize(vec3f(mats.cam_pos.xyz) - fragData.wpos);

//   // from point to light not light to point
//   // Right
//   var light_dir = normalize(dir_light_info.dir);

//   let base_col = vec4f(0.2,0.8,0.2);

//   let ndotv = saturate(dot((norm), view));

//   let light_info:Light_Info = Light_Info(base_col, ndotv, view, norm, T, bitangent);

//   var final_colour =  saturate(burley_brdf_dir(light_info, light_dir)); // Direction
//   final_colour *= dir_light_info.intensity;

// if (INCLUDE_POINT_LIGHTS) {
//   for (var i = 0; i < TOTAL_POINT_LIGHT_NUMBER; i++) {

//     let light_ray = point_light_info[i].pos - fragData.wpos;
    
//     light_dir = normalize(light_ray);
//     let distance = length(light_ray);

//     let inverse_square = (point_light_info[i].attenuation * point_light_info[i].attenuation) / ((distance * distance) + INVERSE_DENOM_CONST);
//     let window_func = pow(max((1 - pow(point_light_info[i].attenuation / R_MAX, 4)), 0), 2);

//     let final_atten = window_func * inverse_square;

//     final_colour += vec4((burley_brdf_dir(light_info, light_dir).xyz * point_light_info[i].intensity * final_atten).xyz, 0); // Point
//     }
//   }

//   // Ambient Light
//   let r_ambient = eval_SH_rep(sh_coeff, norm, SH_COEFF_R_OFFSET) * ONE_OVER_PI;
//   let g_ambient = eval_SH_rep(sh_coeff, norm, SH_COEFF_G_OFFSET) * ONE_OVER_PI;
//   let b_ambient = eval_SH_rep(sh_coeff, norm, SH_COEFF_B_OFFSET) * ONE_OVER_PI;

//    return vec4f(final_colour.x + r_ambient, final_colour.y + g_ambient, final_colour.z + b_ambient, 1);
 }