/*-------------------------------
Booleans to store whether a specific button is pressed or not
 --------------------------------*/
var w = false;
var a = false;
var s = false;
var d = false;
var sp = false;

/*---Key Press Code-----------*/

document.addEventListener(`keydown`, press);
function press(e)
{
    console.log(e.keyCode)
    if((e.keyCode == 65 || e.keyCode == 68) && typeof unlockGameAudio == `function`)
    {
        unlockGameAudio()
    }
    if(e.keyCode == 87){w = true}
    if(e.keyCode == 83){s = true;}
    if(e.keyCode == 65){a = true;}
    if(e.keyCode == 68){d = true;}
    if(e.keyCode == 32){sp = true;}
}

/*---Key Release Code-----------*/
document.addEventListener(`keyup`, release);
function release(e)
{
    if(e.keyCode == 87){w = false;}
    if(e.keyCode == 83){s = false;}
    if(e.keyCode == 65){a = false;}
    if(e.keyCode == 68){d = false;}
    if(e.keyCode == 32){sp = false;}
}

var mouse = {x:0 ,y:0, pressed:false}

document.addEventListener(`mousemove`, move)
document.addEventListener(`mouseup`, rest)
document.addEventListener(`mousedown`, action)

function move(e)
{
    const rect = c.getBoundingClientRect()
    mouse.x = (e.clientX - rect.left) * (c.width / rect.width)
    mouse.y = (e.clientY - rect.top) * (c.height / rect.height)
}
function action(e)
{
    mouse.pressed = true;
    if(typeof unlockGameAudio == `function`)
    {
        unlockGameAudio()
    }
}
function rest(e)
{
    mouse.pressed = false;
}
function clicked(_obj)
{
    if(_obj.isOverPoint(mouse) && mouse.pressed == true)
    {
        return true
    }
    return false;
}

function bindTouch(id, key) {
    var button = document.querySelector(id);
    if (!button) return;
    button.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (key == 'left') a = true;
        if (key == 'right') d = true;
        if (key == 'jump') sp = true;
    });
    button.addEventListener('pointerup', function () {
        if (key == 'left') a = false;
        if (key == 'right') d = false;
        if (key == 'jump') sp = false;
    });
    button.addEventListener('pointercancel', function () {
        if (key == 'left') a = false;
        if (key == 'right') d = false;
        if (key == 'jump') sp = false;
    });
}

bindTouch('#leftBtn', 'left');
bindTouch('#rightBtn', 'right');