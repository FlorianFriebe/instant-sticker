// Local lint rules for motion (docs/Design-Regeln.md, "2 · Bewegung", table "Moment → Bewegung → Haptik").
// They run with `npx expo lint`, so every pull request checks them.

/** Name of a JSX element (`Modal`, `Animated.View` → `View`). */
function elementName(node) {
  const n = node.name;
  if (n.type === 'JSXIdentifier') return n.name;
  if (n.type === 'JSXMemberExpression') return n.property.name;
  return null;
}

/** `style={({ pressed }) => …}`: a press that only fades or recolours. */
const pressScale = {
  meta: {
    type: 'problem',
    docs: { description: 'Every tap answers with the same press (PressableScale), not with its own opacity or colour.' },
    schema: [],
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.name !== 'style' || node.value?.type !== 'JSXExpressionContainer') return;
        const fn = node.value.expression;
        if (fn.type !== 'ArrowFunctionExpression' && fn.type !== 'FunctionExpression') return;
        const param = fn.params[0];
        const usesPressed =
          param?.type === 'ObjectPattern' && param.properties.some((p) => p.key && p.key.name === 'pressed');
        if (usesPressed) {
          context.report({
            node,
            message:
              'Drücken einheitlich über PressableScale aus src/motion (gibt nach und wird etwas dunkler), nicht über eine eigene Style-Funktion mit `pressed`.',
          });
        }
      },
    };
  },
};

/** Android's own Modal animations ignore the app's curve. */
const noNativeModalAnimation = {
  meta: {
    type: 'problem',
    docs: { description: 'Modals move with the app curve: DialogCard, PageModal or SheetModal, never animationType.' },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (elementName(node) !== 'Modal' || node.name.type !== 'JSXIdentifier') return;
        const attr = node.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === 'animationType');
        const value = attr?.value?.type === 'Literal' ? attr.value.value : attr ? 'expression' : 'missing';
        if (value === 'none') return;
        context.report({
          node,
          message:
            'Kein Modal mit Android-Animation: Dialoge über DialogCard, ganze Seiten über PageModal, Sheets über SheetModal (alle auf der glide-Kurve); sonst animationType="none".',
        });
      },
    };
  },
};

/** `Motion.snap` or `{ ...Motion.snap, velocity }`: a spring from the tokens. */
function isTokenSpring(node) {
  if (node?.type === 'MemberExpression') return node.object.type === 'Identifier' && node.object.name === 'Motion';
  if (node?.type !== 'ObjectExpression') return false;
  return (
    node.properties.some((p) => p.type === 'SpreadElement' && isTokenSpring(p.argument)) &&
    !node.properties.some((p) => p.key && ['damping', 'stiffness', 'mass'].includes(p.key.name))
  );
}

/** Own spring numbers feel different from the rest of the app. */
const noOwnSpring = {
  meta: {
    type: 'problem',
    docs: { description: 'Springs come from the Motion tokens; surfaces move with glide().' },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'withSpring') return;
        if (isTokenSpring(node.arguments[1])) return;
        context.report({
          node,
          message: 'Keine eigene Feder: Flächen bewegen sich mit glide()/quickGlide(), Federwerte kommen aus Motion (z. B. Motion.snap).',
        });
      },
    };
  },
};

module.exports = {
  meta: { name: 'instant-sticker-motion' },
  rules: {
    'press-scale': pressScale,
    'no-native-modal-animation': noNativeModalAnimation,
    'no-own-spring': noOwnSpring,
  },
};
