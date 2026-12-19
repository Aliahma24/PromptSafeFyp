type EventName='approval.created'|'approval.resolved'|'snapshot.created'|'snapshot.restored'|'audit.appended';
type Listener=()=>void;const listeners=new Set<Listener>();
export const liveEventBus={publish:(event:EventName)=>{void event;listeners.forEach(listener=>listener())},subscribe:(listener:Listener)=>{listeners.add(listener);return()=>listeners.delete(listener)}};
