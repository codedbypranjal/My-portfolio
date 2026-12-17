registry={}

def register(path):
    def wrapper(func):
        registry[path]=func
        return func
    return wrapper

@register('/hello')
def hello():
    return 'Hello, World!'

@register('/goodbye')
def goodbye():
    return 'Goodbye, World!'

@register('/info')
def info():
    return 'This is the info endpoint.'     

handler=registry['/info']
print(handler())  # Output: This is the info endpoint.

#basic workflow:
#registry dict stores the path:function name mapping

#@register decorator is used to register functions with specific paths

#the register function takes a path as an argument and returns a wrapper function that adds the function to the registry dictionary

#now, when we call handler=registry['/info'], it retrieves the function associated with the '/info' path and assigns it to the variable handler. When we call handler(), it executes the info() function and prints the output.
#then, we can use the registry to dynamically call functions based on their registered paths. This allows for a flexible and organized way to manage different endpoints in our application

def lookup(path):
    if path in registry:
        return registry[path]()
    else:
        return '404 Not Found'
lookup('/info')
lookup('/extra')
