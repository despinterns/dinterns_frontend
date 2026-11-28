import {useAction} from '../api/client';
import {Button,Fault,Field,formData,Modal,value} from './ui';

export function ReviewDialog({program,path,close,onSaved}:{program?:string;path:string;close:()=>void;onSaved:()=>void}){
  const action=useAction(['/student','/reviews/public']);
  const field=program?'experience':'text';
  return <Modal title={program?'Review '+program:'Review the DInterns site'} close={close}>
    <form className="form-stack" onSubmit={event=>{
      const form=formData(event);
      action.mutate({path,body:{rating:Number(value(form,'rating')),[field]:value(form,field),
        suggestions:value(form,'suggestions'),consent:form.has('consent')}},{onSuccess:onSaved});
    }}>
      <Field label="Star rating"><select name="rating" required defaultValue=""><option value="" disabled>Select a rating</option>
        {[1,2,3,4,5].map(star=><option key={star} value={star}>{star} {star===1?'star':'stars'}</option>)}
      </select></Field>
      <Field label={program?'Program experience':'Written site review'}><textarea name={field} minLength={5} maxLength={2000} required/></Field>
      <Field label="Suggestions (optional)"><textarea name="suggestions" maxLength={2000}/></Field>
      <p>All ratings are accepted. Public display is optional.</p>
      <label className="checkbox"><input name="consent" type="checkbox"/>I agree to public display of my name, rating and written review.</label>
      {action.error&&<Fault error={action.error}/>}
      <Button type="submit" busy={action.isPending}>Submit Review</Button>
    </form>
  </Modal>;
}
