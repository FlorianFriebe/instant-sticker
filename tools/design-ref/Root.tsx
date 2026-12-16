/** Design reference: shows the real App, or the building-block page with ?showcase=1. */
import App from '../../App';
import Showcase from './Showcase';
const show = typeof location !== 'undefined' && location.search.includes('showcase=1');
export default function Root() {
  return show ? <Showcase /> : <App />;
}
