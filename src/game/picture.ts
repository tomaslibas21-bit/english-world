/** The picture that is being drawn just now. `t`: the time the browser gives with it (when it goes onto the screen, always whole steps of the screen apart), or 0 between two pictures; `page`: how long the last one took the
 *  page's own thread (ms); `wait`: how long after `t` the page came to it (it was busy with something else). Whoever moves things by "how long since the last picture" reckons with this: the moment at which the page comes to it jumps about, and with it everything that moves. */
export const PICTURE = { t: 0, page: 0, wait: 0 };
export const pictureTime = () => PICTURE.t || performance.now();
