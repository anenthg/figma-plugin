// This plugin will open a window to prompt the user to enter a number, and
// it will then clone the current selection that many times.

// This file holds the main code for plugins. Code in this file has access to
// the *figma dŏcument* via the figma global object.
// You can access browser APIs in the <script> tag inside "ui.html" which has a
// full browser environment (See https://www.figma.com/plugin-docs/how-plugins-run).

// This shows the HTML page in "ui.html".
figma.showUI(__html__);

// Calls to "parent.postMessage" from within the HTML page will trigger this
// callback. The callback will be passed the "pluginMessage" property of the
// posted message.
figma.ui.onmessage =  async (msg: {type: string, count: number}) => {
  // One way of distinguishing between different types of messages sent from
  // your HTML page is to use an object with a "type" property like this.
  if (msg.type === 'create-shapes') {
    const selection = figma.currentPage.selection;

    if (selection.length !== 1) {
      figma.closePlugin('Select exactly one text object inside a frame.');
      return;
    }

    if (msg.count < 1) {
      figma.closePlugin('Enter a clone count of at least 1.');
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

    const fonts = target.getRangeAllFontNames(0, target.characters.length);
    const loadedFonts: FontName[] = [];
    for (const font of fonts) {
      if (!loadedFonts.some((f) => f.family === font.family && f.style === font.style)) {
        await figma.loadFontAsync(font);
        loadedFonts.push(font);
      }
    }

    const clones: SceneNode[] = [];
    const offsetStep = 420; // keep clones spaced so they are easy to find

    for (let i = 0; i < msg.count; i++) {
      const clone = screenFrame.clone();
      clone.x = screenFrame.x + offsetStep * (i + 1);
      clone.y = screenFrame.y;
      clones.push(clone);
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

    const appendCloneSuffix = (textNode: TextNode) => {
      textNode.insertCharacters(textNode.characters.length, ' Clone');
      textNode.setPluginData(tagKey, '');
    };

    for (const clone of clones) {
      const textNode = findTaggedText(clone);
      if (textNode) {
        appendCloneSuffix(textNode);
      }
    }

    target.setPluginData(tagKey, '');

    const resultSelection = [screenFrame, ...clones];
    figma.currentPage.selection = resultSelection;
    figma.viewport.scrollAndZoomIntoView(resultSelection);
    figma.closePlugin(`Cloned frame ${msg.count} time${msg.count === 1 ? '' : 's'} and updated cloned text.`);
    return;
  }

  // Make sure to close the plugin when you're done. Otherwise the plugin will
  // keep running, which shows the cancel button at the bottom of the screen.
  figma.closePlugin();
};
