// This plugin will open a window to prompt the user to enter a number, and
// it will then clone the current selection that many times.

// This file holds the main code for plugins. Code in this file has access to
// the *figma dŏcument* via the figma global object.
// You can access browser APIs in the <script> tag inside "ui.html" which has a
// full browser environment (See https://www.figma.com/plugin-docs/how-plugins-run).

// This shows the HTML page in "ui.html". Set a fixed height for the plugin UI.
figma.showUI(__html__, { height: 500 });

type CreateShapesMessage = {
  type: 'create-shapes';
  org?: 'phonepe' | 'indus';
  apiKey?: string;
};

type CancelMessage = {
  type: 'cancel';
};

type GetTextLayersMessage = {
  type: 'get-text-layers';
};

type RequestApiKeyMessage = {
  type: 'request-api-key';
};

type SaveApiKeyMessage = {
  type: 'save-api-key';
  apiKey?: string;
};

type PluginMessage = CreateShapesMessage | CancelMessage | GetTextLayersMessage | RequestApiKeyMessage | SaveApiKeyMessage;

const CLONE_COUNT: number = 2;
const OPENAI_API_KEY = '';
const OPENAI_COMPLETIONS_URL = 'https://api.openai.com/v1/chat/completions';
const OPENAI_MODEL = 'gpt-4o-mini';

// Load any previously saved API key from clientStorage so plugin side can use it
figma.clientStorage.getAsync('openai_api_key').then((k) => {
  if (k) {
    OPENAI_API_KEY = k as string;
  }
}).catch(() => {});

// Import context files using raw-loader
import contextPhonePe from './context_phonepe.md';
import contextIndus from './context_indus.md';

const ARROW_GAP = 220;
const CLONE_VERTICAL_GAP = -150;
const CLONE_HORIZONTAL_GAP = 30;

const SPLIT_ARROW_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" version="1.0" viewBox="0 0 512 512">
  <path fill-opacity=".2" d="m52.5 21.2-7 7.3 7.3-7c3.9-3.8 7.2-7.1 7.2-7.2 0-.8-1.1.2-7.5 6.9m80.5-3.7c1.9 1.9 3.6 3.5 3.9 3.5s-1-1.6-2.9-3.5-3.6-3.5-3.9-3.5 1 1.6 2.9 3.5m242.5 3.7-7 7.3 7.3-7c6.7-6.4 7.7-7.5 6.9-7.5-.1 0-3.4 3.3-7.2 7.2m78.5-5.9c0 .2 1.5 1.6 3.3 3.3l3.2 2.9-2.9-3.3c-2.8-3-3.6-3.7-3.6-2.9M67.5 63.2l-5 5.3 5.3-5c4.8-4.6 5.7-5.5 4.9-5.5-.1 0-2.5 2.4-5.2 5.2m323.5-.7c-2.4 2.5-4.2 4.5-3.9 4.5s2.5-2 4.9-4.5 4.2-4.5 3.9-4.5-2.5 2-4.9 4.5"/>
  <path fill-opacity=".3" d="M41 32.5C38.6 35 36.8 37 37.1 37s2.5-2 4.9-4.5 4.2-4.5 3.9-4.5-2.5 2-4.9 4.5m323.5-.3-4 4.3 4.3-4c3.9-3.6 4.7-4.5 3.9-4.5-.2 0-2.1 1.9-4.2 4.2"/>
  <path fill-opacity=".5" d="m347.5 49.2-5 5.3 5.3-5c4.8-4.6 5.7-5.5 4.9-5.5-.1 0-2.5 2.4-5.2 5.2m-324 1-5 5.3 5.3-5c2.8-2.7 5.2-5.1 5.2-5.2 0-.8-.9.1-5.5 4.9M121 62.5c3.5 3.6 6.7 6.5 6.9 6.5.3 0-2.4-2.9-5.9-6.5s-6.7-6.5-6.9-6.5c-.3 0 2.4 2.9 5.9 6.5m323 0c3.5 3.6 6.7 6.5 6.9 6.5.3 0-2.4-2.9-5.9-6.5s-6.7-6.5-6.9-6.5c-.3 0 2.4 2.9 5.9 6.5m-330 192c1.3 1.4 2.6 2.5 2.8 2.5.3 0-.5-1.1-1.8-2.5s-2.6-2.5-2.8-2.5c-.3 0 .5 1.1 1.8 2.5"/>
  <path fill-opacity=".6" d="m337.5 59.2-5 5.3 5.3-5c4.8-4.6 5.7-5.5 4.9-5.5-.1 0-2.5 2.4-5.2 5.2m-324 1-5 5.3 5.3-5c2.8-2.7 5.2-5.1 5.2-5.2 0-.8-.9.1-5.5 4.9M137 78.5c5.2 5.2 9.7 9.5 10 9.5.2 0-3.8-4.3-9-9.5s-9.7-9.5-10-9.5c-.2 0 3.8 4.3 9 9.5m322.5-.5c4.9 4.9 9.2 9 9.5 9 .2 0-3.6-4.1-8.5-9-4.9-5-9.2-9-9.5-9-.2 0 3.6 4 8.5 9m-63.1 178.2-1.9 2.3 2.3-1.9c1.2-1.1 2.2-2.1 2.2-2.3 0-.8-.8-.2-2.6 1.9"/>
  <path fill-opacity=".7" d="M502 64.2c4.1 4.5 5 5.3 5 4.5 0-.2-2.1-2.3-4.7-4.7l-4.8-4.5zm-322 1c2.4 2.7 4.5 4.8 4.7 4.8.8 0 0-.9-4.4-5l-4.8-4.5zm150.4 1-1.9 2.3 2.3-1.9c2.1-1.8 2.7-2.6 1.9-2.6-.2 0-1.2 1-2.3 2.2m-324 1-1.9 2.3 2.3-1.9C8.9 65.8 9.5 65 8.7 65c-.2 0-1.2 1-2.3 2.2M473.5 92c2.7 2.7 5.1 5 5.4 5s-1.7-2.3-4.4-5c-2.7-2.8-5.1-5-5.4-5s1.7 2.2 4.4 5m-322 1c2.7 2.7 5.1 5 5.4 5s-1.7-2.3-4.4-5c-2.7-2.8-5.1-5-5.4-5s1.7 2.2 4.4 5m209-.8-4 4.3 4.3-4c3.9-3.6 4.7-4.5 3.9-4.5-.2 0-2.1 1.9-4.2 4.2m-324 1-4 4.3 4.3-4c2.3-2.1 4.2-4 4.2-4.2 0-.8-.9 0-4.5 3.9"/>
  <path fill-opacity=".8" d="M160.5 46c8.2 8.2 15.2 15 15.5 15 .2 0-6.3-6.8-14.5-15-8.2-8.3-15.2-15-15.5-15-.2 0 6.3 6.7 14.5 15m322.5-.5c8 8 14.7 14.5 15 14.5.2 0-6-6.5-14-14.5S469.3 31 469 31c-.2 0 6 6.5 14 14.5m-111 35c-4.1 4.1-7.2 7.5-6.9 7.5.2 0 3.8-3.4 7.9-7.5s7.2-7.5 6.9-7.5c-.2 0-3.8 3.4-7.9 7.5m-324 1c-4.1 4.1-7.2 7.5-6.9 7.5.2 0 3.8-3.4 7.9-7.5s7.2-7.5 6.9-7.5c-.2 0-3.8 3.4-7.9 7.5m27.1 81.1c0 1.1.3 1.4.6.6.3-.7.2-1.6-.1-1.9-.3-.4-.6.2-.5 1.3m362 0c0 1.1.3 1.4.6.6.3-.7.2-1.6-.1-1.9-.3-.4-.6.2-.5 1.3M141 225.3c0 .2 1.5 1.6 3.3 3.3l3.2 2.9-2.9-3.3c-2.8-3-3.6-3.7-3.6-2.9m227.4 2.9-2.9 3.3 3.3-2.9c3-2.8 3.7-3.6 2.9-3.6-.2 0-1.6 1.5-3.3 3.2m-93.3 173.4c0 1.1.3 1.4.6.6.3-.7.2-1.6-.1-1.9-.3-.4-.6.2-.5 1.3"/>
  <path fill-opacity=".9" d="M93.8.7c.6.2 1.8.2 2.5 0 .6-.3.1-.5-1.3-.5s-1.9.2-1.2.5m323 0c.6.2 1.8.2 2.5 0 .6-.3.1-.5-1.3-.5s-1.9.2-1.2.5M48 26.7 35.5 39.5 48.3 27c7-6.9 12.7-12.6 12.7-12.7 0-.8-1.4.6-13 12.4m89-4.2c4.7 4.7 8.7 8.5 9 8.5.2 0-3.3-3.8-8-8.5s-8.7-8.5-9-8.5c-.2 0 3.3 3.8 8 8.5m234 4.2-12.5 12.8L371.3 27c11.8-11.6 13.2-13 12.4-13-.1 0-5.8 5.7-12.7 12.7m89-4.2c4.7 4.7 8.7 8.5 9 8.5.2 0-3.3-3.8-8-8.5s-8.7-8.5-9-8.5c-.2 0 3.3 3.8 8 8.5M65 64.7l-9.5 9.8 9.8-9.5c5.3-5.2 9.7-9.6 9.7-9.7 0-.8-1.2.4-10 9.4m323.5-.5-9 9.3 9.3-9c5-4.9 9.2-9.1 9.2-9.2 0-.8-1.2.4-9.5 8.9M324.2 81c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3M.2 82c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3m511 0c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3m-322 1c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3m153.6 17.7c.6.2 1.8.2 2.5 0 .6-.3.1-.5-1.3-.5s-1.9.2-1.2.5m-324 1c.6.2 1.8.2 2.5 0 .6-.3.1-.5-1.3-.5s-1.9.2-1.2.5m472 0c.6.2 1.8.2 2.5 0 .6-.3.1-.5-1.3-.5s-1.9.2-1.2.5m-322 1c.6.2 1.8.2 2.5 0 .6-.3.1-.5-1.3-.5s-1.9.2-1.2.5M75.2 159c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3m362 0c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3M138 222.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m234.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M148.5 233c1 1.1 2 2 2.3 2s-.3-.9-1.3-2-2-2-2.3-2 .3.9 1.3 2m214.9.2-1.9 2.3 2.3-1.9c2.1-1.8 2.7-2.6 1.9-2.6-.2 0-1.2 1-2.3 2.2M155 238.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m8 7c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m184.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M109 248.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m292.9 1.3c-1.3 1.6-1.2 1.7.4.4.9-.7 1.7-1.5 1.7-1.7 0-.8-.8-.3-2.1 1.3M170 251.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m8 7c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m154.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M122.5 262c1 1.1 2 2 2.3 2s-.3-.9-1.3-2-2-2-2.3-2 .3.9 1.3 2m266.9.2-1.9 2.3 2.3-1.9c2.1-1.8 2.7-2.6 1.9-2.6-.2 0-1.2 1-2.3 2.2M185 264.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m-56 3c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m64 4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m124.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M137 274.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m236.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M200 277.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m-56 3c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m64 4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m94.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M152 287.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m206.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M215 290.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m78.9 3.3-2.4 2.8 2.8-2.4c2.5-2.3 3.2-3.1 2.4-3.1-.2 0-1.4 1.2-2.8 2.7m-70.9 3.7c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m-56 3c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m176.9 1.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M232 305.3c0 .2 1.5 1.6 3.3 3.3l3.2 2.9-2.9-3.3c-2.8-3-3.6-3.7-3.6-2.9m56.2 1.7c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3M182 313.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m146.9 1.3c-1.3 1.6-1.2 1.7.4.4.9-.7 1.7-1.5 1.7-1.7 0-.8-.8-.3-2.1 1.3M197 326.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m78.2 78.6c0 1.4.2 1.9.5 1.2.2-.6.2-1.8 0-2.5-.3-.6-.5-.1-.5 1.3m-20.4 106.7c.6.2 1.8.2 2.5 0 .6-.3.1-.5-1.3-.5s-1.9.2-1.2.5"/>
  <path fill-opacity=".1" d="M451 12.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3M149 33.5c6.9 6.9 12.7 12.5 13 12.5.2 0-5.1-5.6-12-12.5S137.3 21 137 21c-.2 0 5.1 5.6 12 12.5m322.5-.5c6.6 6.6 12.2 12 12.5 12 .2 0-4.9-5.4-11.5-12S460.3 21 460 21c-.2 0 4.9 5.4 11.5 12M379 74.5c-4.1 4.1-7.2 7.5-6.9 7.5.2 0 3.8-3.4 7.9-7.5s7.2-7.5 6.9-7.5c-.2 0-3.8 3.4-7.9 7.5m-324 1c-4.1 4.1-7.2 7.5-6.9 7.5.2 0 3.8-3.4 7.9-7.5s7.2-7.5 6.9-7.5c-.2 0-3.8 3.4-7.9 7.5M142.5 226c1 1.1 2 2 2.3 2s-.3-.9-1.3-2-2-2-2.3-2 .3.9 1.3 2m227.4-.3c-1.3 1.6-1.2 1.7.4.4s2.1-2.1 1.3-2.1c-.2 0-1 .8-1.7 1.7M237 309.4c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m55 11c0 .2.8 1 1.8 1.7 1.5 1.3 1.6 1.2.3-.4s-2.1-2.1-2.1-1.3m-56.9 82.2c0 1.1.3 1.4.6.6.3-.7.2-1.6-.1-1.9-.3-.4-.6.2-.5 1.3"/>
  <path d="M81.5 2.4C70.7 5.9 67 8.9 36.1 38.9 19.3 55.3 4.5 70.4 3.3 72.6-.8 79.7.9 91.1 6.6 96.1c5.6 4.9 15.5 6.4 21.7 3.3 1.8-.9 12.9-11.3 24.8-23.1l21.7-21.6.5 57.9c.3 49.5.7 59.3 2.2 67.4 4.7 25.6 15.1 47.8 32 68.1 3.6 4.3 23.7 22.6 50.4 45.8 24.5 21.2 46.7 40.8 49.4 43.6 10.5 10.8 19.4 27 24 43.4 2 7.2 2.1 10.5 2.6 61.6.6 52.8.6 54.1 2.7 58 3.8 7.1 9.5 10.5 17.4 10.5s13.6-3.4 17.4-10.5c2-3.9 2.1-5.3 2.4-44.5.3-42.4-.6-64.2-3.3-77.2-5-24.3-17.3-48.6-33.4-66-3.6-3.9-26.4-24.4-50.7-45.4-24.3-21.1-46-40.4-48.4-43.1-8.7-9.8-15.7-21.8-20-34.3-4.8-14.1-5-17.5-5-77.8V55.5l21.8 21.7c11.9 11.9 23.1 22.3 24.9 23.2 6.6 3.3 17.8 1.2 22.4-4 5.1-5.9 6.4-15.5 3-22.2-1.1-2-16-17.7-33.3-34.8C124.3 10.1 122.1 8.2 115 5c-6.9-3.2-8.4-3.5-18.5-3.7-7.1-.2-12.4.2-15 1.1m323 0c-10.8 3.5-14.5 6.5-45.2 36.3-17.8 17.3-31.2 31.2-32.4 33.4-3.6 7.1-1.8 18.2 3.7 23 5.6 4.9 15.5 6.4 21.7 3.3 1.8-.9 12.8-11.1 24.5-22.7L398 54.5v57.2c0 60.8-.2 64.2-5 78.3-4.3 12.5-11.3 24.5-20 34.3-2.4 2.7-20.8 19.1-40.9 36.6-20.2 17.5-37.9 33.2-39.3 35-5.1 6-5.1 16.7-.1 22.9 4.5 5.5 8.8 7.7 15.3 7.6 3.1 0 6.8-.7 8.5-1.6 2.7-1.5 13.8-11 63.5-54.3 9.7-8.4 20.2-18.5 23.5-22.4 16.9-20.3 27.3-42.5 32-68.1 1.5-8.1 1.9-17.9 2.2-66.9l.5-57.4 21.2 21.1c11.6 11.5 22.5 21.7 24.3 22.6 6.6 3.3 17.8 1.2 22.4-4 5.1-5.9 6.4-15.5 3-22.2-1.1-2-15.8-17.4-32.8-34.2-29-28.9-31.2-30.8-38.3-34-6.9-3.2-8.4-3.5-18.5-3.7-7.1-.2-12.4.2-15 1.1"/>
  <path fill-opacity=".4" d="m356.5 40.2-4 4.3 4.3-4c3.9-3.6 4.7-4.5 3.9-4.5-.2 0-2.1 1.9-4.2 4.2m-324 1-4 4.3 4.3-4c2.3-2.1 4.2-4 4.2-4.2 0-.8-.9 0-4.5 3.9M204 333.3c0 .2 1.5 1.6 3.3 3.3l3.2 2.9-2.9-3.3c-2.8-3-3.6-3.7-3.6-2.9"/>
</svg>
`;

async function resolveToneContext(org?: 'phonepe' | 'indus'): Promise<string> {
  if (org === 'phonepe') {
    return contextPhonePe.trim();
  } else if (org === 'indus') {
    return contextIndus.trim();
  }
  return '';
}

function createSplitArrowNode(): SceneNode {
  const node = figma.createNodeFromSvg(SPLIT_ARROW_SVG);
  node.name = 'Split Arrow';
  node.rotation = 180; // Rotate 180 degrees
  node.resize(190,190);
  return node;
}

function getAllTextLayersInFrame(frame: FrameNode): Array<{name: string; text: string}> {
  const textLayers: Array<{name: string; text: string}> = [];
  
  function traverse(node: BaseNode) {
    if (node.type === 'TEXT') {
      textLayers.push({
        name: node.name,
        text: node.characters,
      });
    }
    if ('children' in node) {
      for (const child of (node as BaseNode & ChildrenMixin).children) {
        traverse(child);
      }
    }
  }
  
  traverse(frame);
  return textLayers;
}

async function generateCopyWithLLM(params: {
  toneContext: string;
  baseCopy: string;
  variantCount: number;
}): Promise<string[]> {
  const { toneContext, baseCopy, variantCount } = params;
  const systemPrompt = [
    'You are an expert mobile product copywriter.',
    'Write concise, high-impact copy that fits within mobile UI components.',
    'Each of the variations should be unique and different from the original copy.',
    'Do not add any \"\"\" or \'\'\' to the copy.',
    toneContext.trim() ? `Adopt this tone/context:\n${toneContext.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const userPrompt = [
    `Original copy:\n"""${baseCopy.trim()}"""`,
    `Create exactly ${variantCount} unique variations that keep the intent but improve conversion.`,
    'Match the approximate length of the original copy.',
    'Return each variation on a separate line, numbered as "1.", "2.", etc.',
    'Do not include explanations, quotes, or any other text - only the variations.',
  ].join('\n\n');

  console.log("system prompt" + systemPrompt);
  console.log("user prompt" + userPrompt);

  const response = await fetch(OPENAI_COMPLETIONS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.7,
      max_tokens: 300,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${errorText}`);
  }

  const data: any = await response.json();
  let content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('OpenAI response did not include any content.');
  }

  // Parse the response to extract multiple variants
  // Try to split by numbered lines first (1., 2., etc.)
  const lines = content.split('\n').map((line: string) => line.trim()).filter((line: string) => line.length > 0);
  const variants: string[] = [];

  for (const line of lines) {
    // Remove leading numbers and punctuation (e.g., "1.", "2.", "-", etc.)
    let cleaned = line.replace(/^\d+[\.\)]\s*/, '').replace(/^[-•]\s*/, '').trim();
    // Remove quotes if present
    if (cleaned.startsWith('"') || cleaned.startsWith("'")) {
      cleaned = cleaned.slice(1);
    }
    if (cleaned.endsWith('"') || cleaned.endsWith("'")) {
      cleaned = cleaned.slice(0, -1);
    }
    if (cleaned.length > 0) {
      variants.push(cleaned);
    }
  }

  // If we didn't get enough variants, try splitting by other patterns
  if (variants.length < variantCount) {
    // Try splitting by double newlines or other separators
    const altSplit = content.split(/\n\n+/).map((s: string) => s.trim()).filter((s: string) => s.length > 0);
    if (altSplit.length >= variantCount) {
      return altSplit.slice(0, variantCount).map((v: string) => {
        let cleaned = v.replace(/^\d+[\.\)]\s*/, '').replace(/^[-•]\s*/, '').trim();
        if (cleaned.startsWith('"') || cleaned.startsWith("'")) {
          cleaned = cleaned.slice(1);
        }
        if (cleaned.endsWith('"') || cleaned.endsWith("'")) {
          cleaned = cleaned.slice(0, -1);
        }
        return cleaned;
      });
    }
  }

  // Ensure we have at least the requested number of variants
  // If we have fewer, duplicate the last one or use the original
  while (variants.length < variantCount) {
    if (variants.length > 0) {
      variants.push(variants[variants.length - 1]);
    } else {
      variants.push(baseCopy);
    }
  }

  return variants.slice(0, variantCount);
}

// Calls to "parent.postMessage" from within the HTML page will trigger this
// callback. The callback will be passed the "pluginMessage" property of the
// posted message.
figma.ui.onmessage =  async (msg: PluginMessage) => {
  if (msg.type === 'cancel') {
    figma.closePlugin('Cancelled.');
    return;
  }

  // UI requests the stored API key (localStorage is not available inside data: URLs)
  if (msg.type === 'request-api-key') {
    figma.ui.postMessage({ type: 'saved-api-key', apiKey: OPENAI_API_KEY || '' });
    return;
  }

  // UI asks plugin to save the API key to clientStorage
  if (msg.type === 'save-api-key') {
    if (msg.apiKey) {
      OPENAI_API_KEY = msg.apiKey;
      try {
        await figma.clientStorage.setAsync('openai_api_key', msg.apiKey);
      } catch (e) {
        // ignore
      }
    }
    return;
  }

  if (msg.type === 'get-text-layers') {
    // Attempt to find a top-level screen frame automatically.
    const selection = figma.currentPage.selection;

    const findTopLevelFrame = (startNode?: BaseNode | null): FrameNode | null => {
      if (startNode) {
        let screenFrame: FrameNode | null = null;
        let current: BaseNode | null = startNode;
        while (current) {
          if (current.type === 'FRAME') {
            screenFrame = current as FrameNode;
          }
          const parent: BaseNode | null = current.parent;
          if (!parent || parent.type === 'PAGE' || parent.type === 'SECTION') {
            break;
          }
          current = parent;
        }
        if (screenFrame && screenFrame.parent && (screenFrame.parent.type === 'PAGE' || screenFrame.parent.type === 'SECTION')) {
          return screenFrame;
        }
      }

      // Fallback: find the first top-level frame on the current page
      for (const child of figma.currentPage.children) {
        if (child.type === 'FRAME' && child.parent && (child.parent.type === 'PAGE' || child.parent.type === 'SECTION')) {
          return child as FrameNode;
        }
      }

      return null;
    };

    const startNode = selection.length > 0 ? selection[0] : null;
    const topFrame = findTopLevelFrame(startNode);

    if (!topFrame) {
      figma.ui.postMessage({ type: 'text-layers-response', error: 'Could not find a top-level frame on the current page.' });
      return;
    }

    const textLayers = getAllTextLayersInFrame(topFrame);
    figma.ui.postMessage({ type: 'text-layers-response', layers: textLayers });
    return;
  }

  // One way of distinguishing between different types of messages sent from
  // your HTML page is to use an object with a "type" property like this.
  if (msg.type === 'create-shapes') {
    // If the UI provided an API key, persist it and use it for this session
    if ('apiKey' in msg && msg.apiKey) {
      OPENAI_API_KEY = msg.apiKey;
      try {
        await figma.clientStorage.setAsync('openai_api_key', msg.apiKey);
      } catch (e) {
        // ignore persistence errors
      }
    }
    const selection = figma.currentPage.selection;

    if (selection.length !== 1) {
      figma.closePlugin('Select exactly one text object inside a frame.');
      return;
    }

    const target = selection[0];
    if (target.type !== 'TEXT') {
      figma.closePlugin('Selected object must be a text layer.');
      return;
    }

    let screenFrame: FrameNode | null = null;
    let current: BaseNode | null = target;
    while (current) {
      if (current.type === 'FRAME') {
        screenFrame = current as FrameNode;
      }
      const parent: BaseNode | null = current.parent;
      if (!parent || parent.type === 'PAGE' || parent.type === 'SECTION') {
        break;
      }
      current = parent;
    }

    if (!screenFrame || !screenFrame.parent || (screenFrame.parent.type !== 'PAGE' && screenFrame.parent.type !== 'SECTION')) {
      figma.closePlugin('Could not find a top-level screen frame to clone.');
      return;
    }

    const tagKey = 'copywriter-clone-target';
    target.setPluginData(tagKey, '1');

    try {
      const fonts = target.getRangeAllFontNames(0, target.characters.length);
      const loadedFonts: FontName[] = [];
      for (const font of fonts) {
        if (!loadedFonts.some((f) => f.family === font.family && f.style === font.style)) {
          await figma.loadFontAsync(font);
          loadedFonts.push(font);
        }
      }

      if (!OPENAI_API_KEY || !OPENAI_API_KEY.trim()) {
        figma.closePlugin('Set OPENAI_API_KEY inside code.ts before running the plugin.');
        return;
      }

      const baseCopy = target.characters;
      const toneContext = await resolveToneContext(msg.org);
      const clones: SceneNode[] = [];
      const arrowNode = createSplitArrowNode();

      for (let i = 0; i < CLONE_COUNT; i++) {
        const clone = screenFrame.clone();
        clone.x = screenFrame.x;
        clone.y = screenFrame.y;
        clones.push(clone);
      }

      const parent = screenFrame.parent;
      if (parent && 'appendChild' in parent) {
        parent.appendChild(arrowNode);
      } else {
        figma.currentPage.appendChild(arrowNode);
      }

      const arrowWidth = arrowNode.width;
      const arrowHeight = arrowNode.height;
      arrowNode.x = screenFrame.x + (screenFrame.width) / 2 + arrowWidth / 2;
      arrowNode.y = screenFrame.y + screenFrame.height + ARROW_GAP;

      const clonesY = arrowNode.y + arrowHeight + CLONE_VERTICAL_GAP;
      if (clones.length === 2) {
        const leftClone = clones[0];
        const rightClone = clones[1];
        leftClone.x = screenFrame.x  - (screenFrame.width / 2) - CLONE_HORIZONTAL_GAP;
        rightClone.x = screenFrame.x + (screenFrame.width / 2) + CLONE_HORIZONTAL_GAP;
        leftClone.y = clonesY;
        rightClone.y = clonesY;
      } else {
        clones.forEach((clone, index) => {
          clone.x =
            screenFrame.x -
            clone.width -
            CLONE_HORIZONTAL_GAP +
            index * (clone.width + CLONE_HORIZONTAL_GAP * 2 + screenFrame.width);
          clone.y = clonesY;
        });
      }

      const findTaggedText = (node: BaseNode): TextNode | null => {
        if ('getPluginData' in node && node.getPluginData(tagKey) === '1' && node.type === 'TEXT') {
          return node as TextNode;
        }
        if ('children' in node) {
          for (const child of (node as BaseNode & ChildrenMixin).children) {
            const result = findTaggedText(child);
            if (result) {
              return result;
            }
          }
        }
        return null;
      };

      // Generate all variants in a single API call
      const generatedVariants = await generateCopyWithLLM({
        toneContext,
        baseCopy,
        variantCount: CLONE_COUNT,
      });

      // Apply each variant to the corresponding clone
      for (let i = 0; i < clones.length && i < generatedVariants.length; i++) {
        const textNode = findTaggedText(clones[i]);
        if (textNode) {
          textNode.characters = generatedVariants[i];
          textNode.setPluginData(tagKey, '');
        }
      }

      const resultSelection = [screenFrame, arrowNode, ...clones];
      figma.currentPage.selection = resultSelection;
      figma.viewport.scrollAndZoomIntoView(resultSelection);
      figma.closePlugin(`Cloned frame ${CLONE_COUNT} time${CLONE_COUNT === 1 ? '' : 's'} with AI-generated text.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      figma.closePlugin(`Failed to generate copy: ${message}`);
    } finally {
      target.setPluginData(tagKey, '');
    }
    return;
  }

  // Make sure to close the plugin when you're done. Otherwise the plugin will
  // keep running, which shows the cancel button at the bottom of the screen.
  figma.closePlugin();
};

