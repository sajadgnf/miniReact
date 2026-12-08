const createElement = (type, props, ...children) => {
  const { key = null, ...rest } = props ?? {};
  return { type, key, props: { ...rest, children } };
};

const isTextElement = (element) => {
  return typeof element === "string" || typeof element === "number";
};

const isEventProp = (key) => key.startsWith("on");

const handleProps = (key, value, dom, oldValue) => {
  if (isEventProp(key)) {
    const eventName = key.slice(2).toLowerCase();
    if (oldValue) {
      dom.removeEventListener(eventName, oldValue);
    }
    if (value) {
      dom.addEventListener(eventName, value);
    }
  } else {
    dom[key] = value;
  }
};

const createDom = (element) => {
  if (isTextElement(element)) {
    return document.createTextNode(element);
  }

  const dom = document.createElement(element.type);

  Object.entries(element.props).forEach(([key, value]) => {
    if (key === "children")
      value.forEach((child) => dom.appendChild(createDom(child)));
    else handleProps(key, value, dom);
  });

  return dom;
};

const reconcileChildren = (parentDom, oldChildren, newChildren) => {
  const oldDoms = Array.from(parentDom.childNodes);
  const mapChildren = mapOldChildren(oldChildren);
  const usedOldIndexes = new Set()
  let nextDom = null;

  for (let i = newChildren.length - 1; i >= 0; i--) {
    const oldIndex = findOldIndex(newChildren[i], i, oldChildren, mapChildren);
    const isOldIndexExist = oldIndex !== -1 && !usedOldIndexes.has(oldIndex)

    const currentDom = reconcile(
      parentDom,
      isOldIndexExist ? oldChildren[oldIndex] : null,
      newChildren[i],
      isOldIndexExist ? oldDoms[oldIndex] : null,
      nextDom
    );

    if (isOldIndexExist) usedOldIndexes.add(oldIndex)
    nextDom = currentDom;
  }
  return newChildren;
};

const mapOldChildren = (oldChildren) => {
  const oldChildrenMap = new Map();
  oldChildren.forEach((child, index) => {
    if (!isTextElement(child) && child.key !== null)
      oldChildrenMap.set(child.key, index)
  });
  return oldChildrenMap;
};

const findOldIndex = (newChild, newIndex, oldChildren, oldChildrenMap) => {
  if (isTextElement(newChild)) {
    const oldChild = oldChildren[newIndex]
    return isTextElement(oldChild) ? newIndex : -1
  }

  if (newChild.key !== null) {
    return oldChildrenMap.get(newChild.key) ?? -1;
  }

  if (oldChild && !isTextElement(oldChild) && oldChild.key === null && oldChild.type === newChild.type) {
    return newIndex
  }

  return -1
};

const updateProps = (dom, oldProps, newProps) => {
  Object.entries(oldProps).forEach(([key, value]) => {
    if (key === "children") return;

    if (!(key in newProps)) {
      handleProps(key, null, dom, value);
    } else if (newProps[key] !== value) {
      handleProps(key, newProps[key], dom, value);
    }
  });
  Object.entries(newProps).forEach(([key, value]) => {
    if (!(key in oldProps)) {
      handleProps(key, value, dom);
    }
  });
  return newProps;
};

const resolveElement = (element) => {
  if (isTextElement(element)) return element;

  if (typeof element.type === "function")
    return resolveElement(element.type(element.props));

  return {
    ...element,
    props: {
      ...element.props,
      children: [...element.props.children.map(resolveElement)],
    },
  };
};

const moveDom = (parentDom, dom, nextDom) => {
  if (nextDom !== dom) {
    parentDom.insertBefore(dom, nextDom);
  }
};


const reconcile = (parentDom, currentElement, newElement, currentDom, nextDom) => {
  if (currentElement === null) {
    if (newElement === null) return null;

    const dom = isTextElement(newElement)
      ? document.createTextNode(newElement)
      : createDom(newElement);

    parentDom.insertBefore(dom, nextDom ?? null);
    return dom;
  }

  if (newElement === null) {
    parentDom.removeChild(currentDom);
    return null;
  }

  if (isTextElement(currentElement) && isTextElement(newElement)) {
    currentDom.textContent = newElement;
    return currentDom;
  }

  if (isTextElement(currentElement)) {
    const dom = createDom(newElement);
    parentDom.replaceChild(dom, currentDom);
    return dom;
  }

  if (isTextElement(newElement)) {
    const dom = document.createTextNode(newElement);
    parentDom.replaceChild(dom, currentDom);
    return dom;
  }

  if (currentElement.type !== newElement.type) {
    const dom = createDom(newElement);
    parentDom.replaceChild(dom, currentDom);
    return dom;
  }

  reconcileChildren(
    currentDom,
    currentElement.props.children ?? [],
    newElement.props.children ?? [],
  );

  updateProps(currentDom, currentElement.props, newElement.props);

  moveDom(parentDom, currentDom, nextDom);

  return currentDom;
};

let currentElement = null;
let currentDom = null;
const render = (element, container) => {
  const resolvedElement = resolveElement(element);

  currentDom = reconcile(container, currentElement, resolvedElement, currentDom, null);
  currentElement = resolvedElement;
};

let reversed = false;

const App = () =>
  createElement(
    "div",
    { key: 'div' },
    createElement(
      "button",
      {
        key: 'button',
        onClick: () => {
          reversed = !reversed;
          render(createElement(App, null), react);
        },
      },
      "Reverse order",
    ),
    createElement(
      "ul",
      { key: "ul" },
      ...(reversed
        ? [
          createElement("li", { key: "C" }, "C"),
          createElement("li", { key: "A" }, "A"),
          createElement("li", { key: "B" }, "B"),
        ]
        : [
          createElement("li", { key: "A" }, "A"),
          createElement("li", { key: "B" }, "B"),
          createElement("li", { key: "C" }, "C"),
        ]),
    ),
  );

const react = document.getElementById("react");

render(createElement(App, null), react);