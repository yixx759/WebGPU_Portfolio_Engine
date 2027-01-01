import * as helper from './Helper_Funcs.js';

let atlus_info;

export async function load_text_atals()
{
    const text = await helper.load_json("./resources/text_atlas/Open Sans Condensed SemiBold.json");
    const obj = JSON.parse(text);
    atlus_info = new Map(obj["Open Sans Condensed SemiBold"]["600"].chars.map(letter => [letter.char, letter]))
    console.log("JSON OBJ: " +  obj["Open Sans Condensed SemiBold"]["600"].chars[0]);
}


// use common to get get full size of atlus image
// char using x and y to fond where the top left of letter in iamge
// width and height of char is that letters span.
// Use this to get uv 0 adn uv 1 span from 0 to 1 of full image.
// Across qaud
// Make  buffer needs to have pos(have automatted by text render func), uv span on atlas
// POs shoudlnt use world of view matrix can just use 0 - 1 spand of screen space might have to do -1 to 1 test htis 
// in manual shader
// Set unifrom buffer of atalas image once.