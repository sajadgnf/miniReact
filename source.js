const createElement = (type, props, ...children) => {
  return { type, props: { ...props, children } };
};

const isTextElement = (element) => {
  return typeof element === "string" || typeof element === "number"
}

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
}

const createDom = (element) => {
  if (isTextElement(element)) {
    return document.createTextNode(element);
  }

  const dom = document.createElement(element.type);

  Object.entries(element.props).forEach(([key, value]) => {
    if (key === "children")
      value.forEach((child) => dom.appendChild(createDom(child)));
    else handleProps(key, value, dom)
  });

  return dom;
};

const reconcileChildren = (parentDom, oldChildren, newChildren) => {
  const maxLength = Math.max(oldChildren.length, newChildren.length);

  for (let i = maxLength - 1; i >= 0; i--) {
    reconcile(
      parentDom,
      oldChildren[i] ?? null,
      newChildren[i] ?? null,
      i
    );
  }
  return newChildren;
};

const updateProps = (dom, oldProps, newProps) => {
  Object.entries(oldProps).forEach(([key, value]) => {
    if (key === "children") return;

    if (!(key in newProps)) {
      if (typeof value === "function" && isEventProp(key)) dom.removeEventListener(dom[key], value)
      else dom.removeAttribute(key)
    }
    else if (newProps[key] !== value) {
      handleProps(key, newProps[key], dom, value)
    }
  })
  Object.entries(newProps).forEach(([key, value]) => {
    if (!(key in oldProps)) {
      handleProps(key, value, dom)
    }
  })
  return newProps
};

const resolveElement = (element) => {
  if (isTextElement(element)) return element

  if (typeof element.type === "function") return resolveElement(element.type(element.props))

  return {
    ...element,
    props: {
      ...element.props,
      children: [...element.props.children.map(resolveElement)]
    }
  }
}

const reconcile = (parentDom, currentElement, newElement, index) => {
  if (currentElement === null) {
    if (newElement === null) return null

    const dom = isTextElement(newElement) ? document.createTextNode(newElement) : createDom(newElement)

    parentDom.insertBefore(
      dom,
      parentDom.childNodes[index] ?? null
    );
    return newElement
  }

  const currentDom = parentDom.childNodes[index];

  if (newElement === null) {
    parentDom.removeChild(currentDom);
    return newElement
  }

  if (isTextElement(currentElement) && isTextElement(newElement)) {
    currentDom.textContent = newElement;
    return newElement
  }

  if (isTextElement(currentElement)) {
    const dom = createDom(newElement);
    parentDom.replaceChild(
      dom,
      currentDom
    );
    return newElement
  }

  if (isTextElement(newElement)) {
    const dom = document.createTextNode(newElement);
    parentDom.replaceChild(dom, currentDom)
    return newElement
  }

  if (currentElement.type !== newElement.type) {
    const dom = createDom(newElement);
    parentDom.replaceChild(dom, currentDom);
    return newElement
  }

  reconcileChildren(currentDom, currentElement.props.children ?? [], newElement.props.children ?? [])

  updateProps(currentDom, currentElement.props, newElement.props)

  return newElement
};


let currentElement = null;
const render = (element, container) => {
  const resolvedElement = resolveElement(element);

  currentElement = reconcile(container, currentElement, resolvedElement, 0);
};

let toggle = true;

const App = () => {
  return createElement(
    "button",
    {
      id: "my-button",
      className: toggle ? "red" : "blue",
      onClick: () => {
        console.log("Clicked");
        toggle = !toggle;
        render(createElement(App, null), react);
      }
    },
    toggle ? "ON" : "OFF"
  );
};

const react = document.getElementById("react");

render(createElement(App, null), react);
