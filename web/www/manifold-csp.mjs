import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

// Only for the installed manifold-3d 3.3.2 Emscripten glue. Do not alter the
// package, the wasm or the site's CSP. Fail the build if the ABI changes.
const expected='9392f8e3b7f9d3cae83c0e7c5a17acaaf017230b8931b3739fb21ea4c852a0b5'
const bindings=String.raw`
function craftInvokerFunction(humanName,argTypes,classType,invoke,target,isAsync) {
  if (argTypes.length < 2 || isAsync) throwBindingError('Unsupported binding '+humanName)
  const method=argTypes[1]!==null && classType!==null
  const start=method ? 1 : 2
  const useStack=usesDestructorStack(argTypes)
  const result=argTypes[0]
  return createNamedFunction(humanName,function(...args) {
    if(args.length!==argTypes.length-2) throwBindingError('function '+humanName+' called with '+args.length+' arguments, expected '+(argTypes.length-2))
    const destructors=useStack ? [] : null
    const wire=[]
    for(let i=start;i<argTypes.length;i++) {
      wire.push(argTypes[i].toWireType(destructors,i===1 ? this : args[i-2]))
    }
    const value=invoke(target,...wire)
    if(useStack) runDestructors(destructors)
    else for(let i=start;i<argTypes.length;i++){
      const release=argTypes[i].destructorFunction
      if(release!==null) release(wire[i-start])
    }
    if(result.name!=='void') return result.fromWireType(value)
  })
}
function __emval_get_method_caller(argCount,argTypes,kind) {
  const types=emval_lookupTypes(argCount,argTypes>>>0)
  const ret=types.shift()
  const call=function(obj,func,destructorsRef,ptr) {
    const args=[]
    for(const type of types) {
      args.push(type.readValueFromPointer(ptr))
      ptr+=type.argPackAdvance
    }
    let value
    if(kind===1) value=Reflect.construct(func,args)
    else if(kind===0) value=func.call(obj,...args)
    else value=func.call(...args)
    if(!ret.isVoid) return emval_returnValue(ret,destructorsRef,value)
  }
  return emval_addMethodCaller(createNamedFunction('methodCaller',call))
}
`

function splice(code,from,to,replacement) {
  const a=code.indexOf(from), b=code.indexOf(to,a)
  assert(a>=0 && b>a && a===code.lastIndexOf(from) && b===code.lastIndexOf(to))
  return code.slice(0,a)+replacement+code.slice(b)
}
export function manifoldCsp(){
  return {
    name:'manifold-static-bindings', enforce:'pre',
    transform(code,id){
      if(!id.replaceAll('\\','/').endsWith('/manifold-3d/manifold.js'))return null
      assert.equal(createHash('sha256').update(code).digest('hex'),expected,'Revisar ABI de Manifold')
      code=splice(code,'function newFunc(','var __embind_register_class_constructor=',bindings)
      code=splice(code,'function __emval_get_method_caller(argCount,argTypes,kind){','function __emval_get_property(','')
      assert(!code.includes('newFunc('))
      return {code,map:null}
    }
  }
}
